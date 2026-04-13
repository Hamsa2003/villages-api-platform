#!/usr/bin/env python3
"""
VillageAPI — Data Import Script
Imports India village data from either:
1. The original MDDS Excel format, or
2. A cleaned CSV with columns: state,district,subdistrict,village

into PostgreSQL via direct SQL using psycopg2.

Usage:
    pip install pandas psycopg2-binary openpyxl python-dotenv tqdm
    python import.py --file path/to/data.xlsx
    python import.py --file path/to/final_cleaned_villages.csv
"""

import argparse
import os
import sys
import logging
from datetime import datetime

import pandas as pd
import psycopg2
from psycopg2.extras import execute_values
from dotenv import load_dotenv
from tqdm import tqdm

load_dotenv()

logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s [%(levelname)s] %(message)s',
    handlers=[
        logging.StreamHandler(),
        logging.FileHandler(f'import_{datetime.now().strftime("%Y%m%d_%H%M%S")}.log'),
    ]
)
log = logging.getLogger(__name__)

# ─── Expected column mappings ──────────────────────────────────────────────────
COLUMN_MAP = {
    'MDDS STC':          'state_code',
    'STATE NAME':        'state_name',
    'MDDS DTC':          'district_code',
    'DISTRICT NAME':     'district_name',
    'MDDS Sub_DT':       'subdistrict_code',
    'SUB-DISTRICT NAME': 'subdistrict_name',
    'MDDS PLCN':         'village_code',
    'Area Name':         'village_name',
}

CSV_COLUMN_MAP = {
    'state': 'state_name',
    'district': 'district_name',
    'subdistrict': 'subdistrict_name',
    'village': 'village_name',
}

BATCH_SIZE = 5000


def get_connection():
    db_url = os.environ.get('DATABASE_URL')
    if not db_url:
        log.error('DATABASE_URL not set in environment')
        sys.exit(1)
    return psycopg2.connect(db_url)


def load_data(filepath: str) -> pd.DataFrame:
    log.info(f'📂 Loading data file: {filepath}')
    ext = os.path.splitext(filepath)[1].lower()

    if ext == '.csv':
        df = pd.read_csv(filepath, dtype=str)
    else:
        df = pd.read_excel(filepath, dtype=str)

    df.columns = df.columns.str.strip()

    if all(col in df.columns for col in COLUMN_MAP):
        df = df.rename(columns=COLUMN_MAP)
        required = ['village_code', 'village_name', 'state_code', 'district_code', 'subdistrict_code']
        df = df.dropna(subset=required)

        for col in df.columns:
            df[col] = df[col].astype(str).str.strip()

        log.info(f'✅ Loaded {len(df):,} MDDS rows after cleaning')
        return df

    if all(col in df.columns for col in CSV_COLUMN_MAP):
        df = df.rename(columns=CSV_COLUMN_MAP)
        required = ['state_name', 'district_name', 'subdistrict_name', 'village_name']
        df = df.dropna(subset=required)

        for col in required:
            df[col] = df[col].astype(str).str.strip()

        df = df[df['state_name'].ne('') & df['district_name'].ne('') & df['subdistrict_name'].ne('') & df['village_name'].ne('')]
        df = df.drop_duplicates(subset=required).reset_index(drop=True)

        state_lookup = (
            df[['state_name']]
            .drop_duplicates()
            .sort_values('state_name')
            .reset_index(drop=True)
        )
        state_lookup['state_code'] = state_lookup.index.map(lambda i: f'S{i + 1:03d}')
        df = df.merge(state_lookup, on='state_name', how='left')

        district_lookup = (
            df[['state_name', 'district_name']]
            .drop_duplicates()
            .sort_values(['state_name', 'district_name'])
            .reset_index(drop=True)
        )
        district_lookup['district_code'] = district_lookup.index.map(lambda i: f'D{i + 1:05d}')
        df = df.merge(district_lookup, on=['state_name', 'district_name'], how='left')

        subdistrict_lookup = (
            df[['state_name', 'district_name', 'subdistrict_name']]
            .drop_duplicates()
            .sort_values(['state_name', 'district_name', 'subdistrict_name'])
            .reset_index(drop=True)
        )
        subdistrict_lookup['subdistrict_code'] = subdistrict_lookup.index.map(lambda i: f'SD{i + 1:06d}')
        df = df.merge(subdistrict_lookup, on=['state_name', 'district_name', 'subdistrict_name'], how='left')

        village_lookup = (
            df[['state_name', 'district_name', 'subdistrict_name', 'village_name']]
            .drop_duplicates()
            .sort_values(['state_name', 'district_name', 'subdistrict_name', 'village_name'])
            .reset_index(drop=True)
        )
        village_lookup['village_code'] = village_lookup.index.map(lambda i: f'V{i + 1:07d}')
        df = df.merge(village_lookup, on=['state_name', 'district_name', 'subdistrict_name', 'village_name'], how='left')

        log.info(f'✅ Loaded {len(df):,} CSV rows after cleaning')
        return df

    log.error(f'Unsupported file format or missing columns')
    log.info(f'Found columns: {list(df.columns)}')
    log.info(f'Expected MDDS columns: {list(COLUMN_MAP.keys())}')
    log.info(f'Expected CSV columns: {list(CSV_COLUMN_MAP.keys())}')
    sys.exit(1)


def import_data(df: pd.DataFrame, conn):
    cur = conn.cursor()

    # ── Country ────────────────────────────────────────────────────────────────
    log.info('🌍 Ensuring Country: India')
    cur.execute("""
        INSERT INTO "Country" (name, code, "createdAt", "updatedAt")
        VALUES ('India', 'IN', NOW(), NOW())
        ON CONFLICT (code) DO NOTHING
        RETURNING id
    """)
    row = cur.fetchone()
    if row:
        country_id = row[0]
    else:
        cur.execute('SELECT id FROM "Country" WHERE code = \'IN\'')
        country_id = cur.fetchone()[0]
    conn.commit()
    log.info(f'   Country ID: {country_id}')

    # ── States ─────────────────────────────────────────────────────────────────
    log.info('🗺️  Importing states...')
    states = df[['state_code', 'state_name']].drop_duplicates('state_code')
    state_id_map = {}

    for _, row in tqdm(states.iterrows(), total=len(states), desc='States'):
        cur.execute("""
            INSERT INTO "State" (code, name, "countryId", "createdAt", "updatedAt")
            VALUES (%s, %s, %s, NOW(), NOW())
            ON CONFLICT (code) DO UPDATE SET name = EXCLUDED.name, "updatedAt" = NOW()
            RETURNING id
        """, (row['state_code'], row['state_name'], country_id))
        state_id_map[row['state_code']] = cur.fetchone()[0]
    conn.commit()
    log.info(f'   ✅ {len(state_id_map)} states upserted')

    # ── Districts ──────────────────────────────────────────────────────────────
    log.info('🏙️  Importing districts...')
    districts = df[['district_code', 'district_name', 'state_code']].drop_duplicates(['district_code', 'state_code'])
    district_id_map = {}

    for _, row in tqdm(districts.iterrows(), total=len(districts), desc='Districts'):
        state_id = state_id_map.get(row['state_code'])
        if not state_id:
            continue
        cur.execute("""
            INSERT INTO "District" (code, name, "stateId", "createdAt", "updatedAt")
            VALUES (%s, %s, %s, NOW(), NOW())
            ON CONFLICT (code, "stateId") DO UPDATE SET name = EXCLUDED.name, "updatedAt" = NOW()
            RETURNING id
        """, (row['district_code'], row['district_name'], state_id))
        district_id_map[(row['district_code'], row['state_code'])] = cur.fetchone()[0]
    conn.commit()
    log.info(f'   ✅ {len(district_id_map)} districts upserted')

    # ── SubDistricts ───────────────────────────────────────────────────────────
    log.info('🏘️  Importing sub-districts...')
    subdistricts = df[['subdistrict_code', 'subdistrict_name', 'district_code', 'state_code']].drop_duplicates(
        ['subdistrict_code', 'district_code', 'state_code'])
    subdistrict_id_map = {}

    for _, row in tqdm(subdistricts.iterrows(), total=len(subdistricts), desc='Sub-Districts'):
        district_id = district_id_map.get((row['district_code'], row['state_code']))
        if not district_id:
            continue
        cur.execute("""
            INSERT INTO "SubDistrict" (code, name, "districtId", "createdAt", "updatedAt")
            VALUES (%s, %s, %s, NOW(), NOW())
            ON CONFLICT (code, "districtId") DO UPDATE SET name = EXCLUDED.name, "updatedAt" = NOW()
            RETURNING id
        """, (row['subdistrict_code'], row['subdistrict_name'], district_id))
        subdistrict_id_map[(row['subdistrict_code'], row['district_code'], row['state_code'])] = cur.fetchone()[0]
    conn.commit()
    log.info(f'   ✅ {len(subdistrict_id_map)} sub-districts upserted')

    # ── Villages (batch) ───────────────────────────────────────────────────────
    log.info('🏡 Importing villages in batches...')
    total_villages = 0
    skipped = 0
    village_batch = []

    for _, row in tqdm(df.iterrows(), total=len(df), desc='Villages'):
        sd_key = (row['subdistrict_code'], row['district_code'], row['state_code'])
        subdistrict_id = subdistrict_id_map.get(sd_key)
        if not subdistrict_id:
            skipped += 1
            continue

        village_batch.append((row['village_code'], row['village_name'], subdistrict_id))

        if len(village_batch) >= BATCH_SIZE:
            total_villages += flush_villages(cur, village_batch)
            conn.commit()
            village_batch = []

    if village_batch:
        total_villages += flush_villages(cur, village_batch)
        conn.commit()

    log.info(f'   ✅ {total_villages:,} villages inserted/updated ({skipped} skipped)')

    # ── Summary ────────────────────────────────────────────────────────────────
    cur.execute('SELECT COUNT(*) FROM "State"')
    log.info(f'\n📊 Final counts:')
    log.info(f'   States:       {cur.fetchone()[0]:,}')
    cur.execute('SELECT COUNT(*) FROM "District"')
    log.info(f'   Districts:    {cur.fetchone()[0]:,}')
    cur.execute('SELECT COUNT(*) FROM "SubDistrict"')
    log.info(f'   Sub-Districts:{cur.fetchone()[0]:,}')
    cur.execute('SELECT COUNT(*) FROM "Village"')
    log.info(f'   Villages:     {cur.fetchone()[0]:,}')
    cur.close()


def flush_villages(cur, batch):
    execute_values(cur, """
        INSERT INTO "Village" (code, name, "subDistrictId", "createdAt", "updatedAt")
        VALUES %s
        ON CONFLICT (code) DO UPDATE SET name = EXCLUDED.name, "updatedAt" = NOW()
    """, [(v[0], v[1], v[2]) for v in batch],
    template='(%s, %s, %s, NOW(), NOW())')
    return len(batch)


def verify_sample(conn):
    log.info('\n🔍 Verification — sample hierarchy:')
    cur = conn.cursor()
    cur.execute("""
        SELECT s.name, d.name, sd.name, v.name, v.code
        FROM "Village" v
        JOIN "SubDistrict" sd ON v."subDistrictId" = sd.id
        JOIN "District"    d  ON sd."districtId"   = d.id
        JOIN "State"       s  ON d."stateId"        = s.id
        ORDER BY RANDOM()
        LIMIT 5
    """)
    rows = cur.fetchall()
    for r in rows:
        log.info(f'   {r[0]} → {r[1]} → {r[2]} → {r[3]} ({r[4]})')
    cur.close()


def main():
    parser = argparse.ArgumentParser(description='Import MDDS village data into VillageAPI database')
    parser.add_argument('--file', required=True, help='Path to MDDS Excel (.xlsx) file')
    parser.add_argument('--verify', action='store_true', help='Run verification queries after import')
    args = parser.parse_args()

    if not os.path.exists(args.file):
        log.error(f'File not found: {args.file}')
        sys.exit(1)

    log.info('🚀 VillageAPI Data Import Started')
    log.info('=' * 60)

    df = load_data(args.file)
    conn = get_connection()

    try:
        import_data(df, conn)
        if args.verify:
            verify_sample(conn)
        log.info('\n✅ Import completed successfully!')
    except Exception as e:
        conn.rollback()
        log.error(f'Import failed: {e}', exc_info=True)
        sys.exit(1)
    finally:
        conn.close()


if __name__ == '__main__':
    main()

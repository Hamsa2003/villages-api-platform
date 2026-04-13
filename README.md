# 🗺️ VillageAPI Platform

> **All India Villages API** — Production-grade SaaS platform providing comprehensive village-level geographical data for 600,000+ Indian villages via a REST API.

---

## 📁 Project Structure

```
village-api/
├── backend/            ← Node.js + Express API server
│   ├── prisma/         ← Database schema & migrations
│   └── src/
│       ├── routes/     ← Route definitions
│       ├── controllers/← Business logic
│       ├── middleware/ ← Auth, rate-limit, logging
│       └── utils/      ← Redis, helpers, logger
├── frontend-admin/     ← React admin dashboard (port 5173)
├── frontend-b2b/       ← React B2B user portal (port 5174)
├── demo-client/        ← Contact form demo app (port 5175)
├── data-import/        ← Python MDDS Excel import script
└── vercel.json         ← Deployment config
```

---

## ⚡ Quick Start (Local Development)

### Prerequisites
- Node.js 18+
- Python 3.10+
- PostgreSQL (via NeonDB or local)
- Redis (via Upstash or local)

---

### Step 1 — Clone & Install

```bash
# Install all dependencies
cd village-api

# Backend
cd backend && npm install && cd ..

# Frontend Admin
cd frontend-admin && npm install && cd ..

# Frontend B2B
cd frontend-b2b && npm install && cd ..

# Demo Client
cd demo-client && npm install && cd ..
```

---

### Step 2 — Configure Environment

```bash
# Copy example env files
cp backend/.env.example backend/.env

# Edit backend/.env with your credentials:
# - DATABASE_URL  → NeonDB PostgreSQL connection string
# - REDIS_URL     → Upstash Redis URL
# - JWT_SECRET    → Random secret string (generate with: openssl rand -hex 32)
# - ADMIN_EMAIL   → Your admin login email
# - ADMIN_PASSWORD → Your admin password
```

**Get free NeonDB:** https://neon.tech  
**Get free Upstash Redis:** https://upstash.com

---

### Step 3 — Initialize Database

```bash
cd backend

# Generate Prisma client
npx prisma generate

# Push schema to database (creates all tables)
npx prisma db push

# (Optional) Open Prisma Studio to browse DB visually
npx prisma studio
```

---

### Step 4 — Start Backend

```bash
cd backend
npm run dev
# → API running at http://localhost:3000
# → Admin user auto-seeded from ADMIN_EMAIL/ADMIN_PASSWORD in .env
```

---

### Step 5 — Start Frontends

Open 3 additional terminal windows:

```bash
# Terminal 2 — Admin Dashboard
cd frontend-admin && npm run dev
# → http://localhost:5173

# Terminal 3 — B2B Portal
cd frontend-b2b && npm run dev
# → http://localhost:5174

# Terminal 4 — Demo Contact Form
cd demo-client && npm run dev
# → http://localhost:5175
```

---

### Step 6 — Import Village Data

```bash
cd data-import

# Install Python dependencies
pip install -r requirements.txt

# Run import (provide your MDDS Excel file)
python import.py --file /path/to/mdds_villages.xlsx --verify

# Expected output:
# ✅ 36 states, 700+ districts, 6000+ sub-districts, 600,000+ villages
```

**MDDS Data Source:** Download from the Ministry of Drinking Water & Sanitation (MDDS) or use the provided sample dataset.

---

## 🔑 Default Login Credentials

| Role  | URL                      | Email                    | Password         |
|-------|--------------------------|--------------------------|------------------|
| Admin | http://localhost:5173    | (from your .env)         | (from your .env) |
| B2B   | http://localhost:5174    | Register new account     | —                |

---

## 🌐 API Quick Reference

### Authentication
All API requests need an API key header:
```
X-API-Key: ak_your_api_key_here
```

### Endpoints

| Method | Endpoint                            | Description                   |
|--------|-------------------------------------|-------------------------------|
| GET    | `/v1/autocomplete?q=man`            | Typeahead village search      |
| GET    | `/v1/search?q=manibeli&state=Maha`  | Full search with filters      |
| GET    | `/v1/states`                        | List all states               |
| GET    | `/v1/states/:id/districts`          | Districts in a state          |
| GET    | `/v1/districts/:id/subdistricts`    | Sub-districts in a district   |
| GET    | `/v1/subdistricts/:id/villages`     | Villages in a sub-district    |
| GET    | `/v1/villages/:id`                  | Single village detail         |
| GET    | `/health`                           | Health check                  |

### Sample Response (Autocomplete)
```json
{
  "success": true,
  "count": 3,
  "data": [
    {
      "value": "village_id_525002",
      "label": "Manibeli",
      "fullAddress": "Manibeli, Akkalkuwa, Nandurbar, Maharashtra, India",
      "hierarchy": {
        "villageId": 525002,
        "village": "Manibeli",
        "subDistrict": "Akkalkuwa",
        "district": "Nandurbar",
        "state": "Maharashtra",
        "country": "India"
      }
    }
  ]
}
```

---

## 🏗️ Architecture

```
Client (React SPA)
      │
      ▼
Express.js API (Node.js)
   ├── JWT Auth Middleware
   ├── API Key Auth Middleware
   ├── Redis Rate Limiter
   └── Async API Logger
      │
      ├──► NeonDB PostgreSQL
      │       Country → State → District → SubDistrict → Village
      │
      └──► Redis (Upstash)
              Caching · Rate limits · Session data
```

---

## 💳 Subscription Plans

| Plan      | Price     | Daily Requests | States       |
|-----------|-----------|----------------|--------------|
| Free      | $0        | 5,000          | Single state |
| Premium   | $49/month | 50,000         | 5 states     |
| Pro       | $199/month| 300,000        | All states   |
| Unlimited | $499/month| 1,000,000      | All + SLA    |

---

## 🚀 Production Deployment (Vercel)

```bash
# Install Vercel CLI
npm i -g vercel

# Deploy backend API
cd backend && vercel

# Deploy admin frontend
cd ../frontend-admin && vercel

# Deploy B2B portal
cd ../frontend-b2b && vercel

# Deploy demo
cd ../demo-client && vercel
```

Set environment variables in Vercel dashboard matching backend/.env.

---

## 🗄️ Database Schema

```
Country (1) ──► State (36) ──► District (700+) ──► SubDistrict (6000+) ──► Village (600,000+)
                     │
                     └──► UserStateAccess ◄── User ──► ApiKey ──► ApiLog
```

---

## 🛠️ Tech Stack

| Layer     | Technology                          |
|-----------|-------------------------------------|
| Backend   | Node.js, Express.js                 |
| Database  | NeonDB (PostgreSQL) via Prisma ORM  |
| Cache     | Redis (Upstash)                     |
| Auth      | JWT + bcrypt                        |
| Frontend  | React 18, Vite, TypeScript          |
| Styling   | Tailwind CSS                        |
| Charts    | Recharts                            |
| State     | Zustand                             |
| Data Import | Python, pandas, psycopg2          |
| Deployment| Vercel                              |

---

## 👥 Team Task Division (Capstone)

| Member | Responsibilities |
|--------|-----------------|
| 1      | Backend API + Auth + Rate Limiting |
| 2      | Database design + Prisma schema + Data import Python script |
| 3      | Admin dashboard (React) |
| 4      | B2B portal + Demo client (React) |

---

## 📚 Learning Resources

- **Node.js + Express:** https://expressjs.com/en/guide/routing.html
- **Prisma ORM:** https://www.prisma.io/docs
- **React + Vite:** https://vitejs.dev/guide/
- **Tailwind CSS:** https://tailwindcss.com/docs
- **Recharts:** https://recharts.org/en-US/api
- **NeonDB:** https://neon.tech/docs
- **Upstash Redis:** https://upstash.com/docs

---

## 📄 License

MIT — Built as a Capstone Project. Not for commercial redistribution of MDDS data.

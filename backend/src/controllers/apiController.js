const { PrismaClient } = require('@prisma/client');
const { cacheGet, cacheSet } = require('../utils/redis');
const { successResponse, errorResponse } = require('../utils/helpers');

const prisma = new PrismaClient();

// ─── GET /v1/search ────────────────────────────────────────────────────────────
async function search(req, res) {
  const { q, state, district, subDistrict, limit = 25, page = 1 } = req.query;
  if (!q || q.length < 2) return errorResponse(res, 400, 'INVALID_QUERY', 'Query must be at least 2 characters');

  const pageSize = Math.min(parseInt(limit) || 25, 100);
  const skip = (parseInt(page) - 1) * pageSize;

  const where = {
    name: { contains: q, mode: 'insensitive' },
  };

  // Hierarchical filters
  if (subDistrict) {
    where.subDistrict = { name: { contains: subDistrict, mode: 'insensitive' } };
  }
  if (district) {
    where.subDistrict = { ...(where.subDistrict || {}), district: { name: { contains: district, mode: 'insensitive' } } };
  }
  if (state) {
    const stateFilter = { name: { contains: state, mode: 'insensitive' } };
    if (where.subDistrict?.district) {
      where.subDistrict.district.state = stateFilter;
    } else if (where.subDistrict) {
      where.subDistrict.district = { state: stateFilter };
    } else {
      where.subDistrict = { district: { state: stateFilter } };
    }
  }

  const [villages, total] = await Promise.all([
    prisma.village.findMany({
      where,
      take: pageSize,
      skip,
      include: {
        subDistrict: { include: { district: { include: { state: { include: { country: true } } } } } }
      }
    }),
    prisma.village.count({ where }),
  ]);

  const data = villages.map(formatVillage);
  return successResponse(res, data, total, { page: parseInt(page), pageSize, totalPages: Math.ceil(total / pageSize) });
}

// ─── GET /v1/autocomplete ──────────────────────────────────────────────────────
async function autocomplete(req, res) {
  const { q, hierarchyLevel = 'village' } = req.query;
  if (!q || q.length < 2) return errorResponse(res, 400, 'INVALID_QUERY', 'Query must be at least 2 characters');

  const cacheKey = `autocomplete:${hierarchyLevel}:${q.toLowerCase()}`;
  const cached = await cacheGet(cacheKey);
  if (cached) return successResponse(res, cached, cached.length);

  const villages = await prisma.village.findMany({
    where: { name: { startsWith: q, mode: 'insensitive' } },
    take: 10,
    include: {
      subDistrict: { include: { district: { include: { state: { include: { country: true } } } } } }
    }
  });

  const data = villages.map(v => ({
    value: `village_id_${v.id}`,
    label: v.name,
    fullAddress: `${v.name}, ${v.subDistrict.name}, ${v.subDistrict.district.name}, ${v.subDistrict.district.state.name}, ${v.subDistrict.district.state.country.name}`,
    hierarchy: {
      villageId: v.id,
      village: v.name,
      subDistrictId: v.subDistrictId,
      subDistrict: v.subDistrict.name,
      districtId: v.subDistrict.districtId,
      district: v.subDistrict.district.name,
      stateId: v.subDistrict.district.stateId,
      state: v.subDistrict.district.state.name,
      country: v.subDistrict.district.state.country.name,
    }
  }));

  await cacheSet(cacheKey, data, 1800);
  return successResponse(res, data, data.length);
}

// ─── GET /v1/states ────────────────────────────────────────────────────────────
async function getStates(req, res) {
  const cacheKey = 'states:all';
  const cached = await cacheGet(cacheKey);
  if (cached) return successResponse(res, cached, cached.length);

  const states = await prisma.state.findMany({
    orderBy: { name: 'asc' },
    include: { _count: { select: { districts: true } } }
  });

  const data = states.map(s => ({ id: s.id, code: s.code, name: s.name, districtCount: s._count.districts }));
  await cacheSet(cacheKey, data, 86400);
  return successResponse(res, data, data.length);
}

// ─── GET /v1/states/:id/districts ─────────────────────────────────────────────
async function getDistricts(req, res) {
  const stateId = parseInt(req.params.id);
  const cacheKey = `districts:state:${stateId}`;
  const cached = await cacheGet(cacheKey);
  if (cached) return successResponse(res, cached, cached.length);

  const districts = await prisma.district.findMany({
    where: { stateId },
    orderBy: { name: 'asc' },
    include: { _count: { select: { subDistricts: true } } }
  });

  const data = districts.map(d => ({ id: d.id, code: d.code, name: d.name, stateId: d.stateId, subDistrictCount: d._count.subDistricts }));
  await cacheSet(cacheKey, data, 86400);
  return successResponse(res, data, data.length);
}

// ─── GET /v1/districts/:id/subdistricts ───────────────────────────────────────
async function getSubDistricts(req, res) {
  const districtId = parseInt(req.params.id);
  const cacheKey = `subdistricts:district:${districtId}`;
  const cached = await cacheGet(cacheKey);
  if (cached) return successResponse(res, cached, cached.length);

  const subDistricts = await prisma.subDistrict.findMany({
    where: { districtId },
    orderBy: { name: 'asc' },
    include: { _count: { select: { villages: true } } }
  });

  const data = subDistricts.map(s => ({ id: s.id, code: s.code, name: s.name, districtId: s.districtId, villageCount: s._count.villages }));
  await cacheSet(cacheKey, data, 86400);
  return successResponse(res, data, data.length);
}

// ─── GET /v1/subdistricts/:id/villages ────────────────────────────────────────
async function getVillages(req, res) {
  const subDistrictId = parseInt(req.params.id);
  const page = Math.max(1, parseInt(req.query.page) || 1);
  const limit = Math.min(parseInt(req.query.limit) || 50, 500);
  const skip = (page - 1) * limit;

  const [villages, total] = await Promise.all([
    prisma.village.findMany({ where: { subDistrictId }, take: limit, skip, orderBy: { name: 'asc' } }),
    prisma.village.count({ where: { subDistrictId } }),
  ]);

  const data = villages.map(v => ({ id: v.id, code: v.code, name: v.name, subDistrictId: v.subDistrictId }));
  return successResponse(res, data, total, { page, pageSize: limit, totalPages: Math.ceil(total / limit) });
}

// ─── GET /v1/villages/:id ─────────────────────────────────────────────────────
async function getVillage(req, res) {
  const id = parseInt(req.params.id);
  const village = await prisma.village.findUnique({
    where: { id },
    include: {
      subDistrict: { include: { district: { include: { state: { include: { country: true } } } } } }
    }
  });
  if (!village) return errorResponse(res, 404, 'NOT_FOUND', 'Village not found');
  return successResponse(res, formatVillage(village));
}

// ─── Helper ───────────────────────────────────────────────────────────────────
function formatVillage(v) {
  return {
    value: `village_id_${v.id}`,
    label: v.name,
    code: v.code,
    fullAddress: `${v.name}, ${v.subDistrict.name}, ${v.subDistrict.district.name}, ${v.subDistrict.district.state.name}, ${v.subDistrict.district.state.country.name}`,
    hierarchy: {
      villageId: v.id,
      village: v.name,
      subDistrictId: v.subDistrictId,
      subDistrict: v.subDistrict.name,
      districtId: v.subDistrict.districtId,
      district: v.subDistrict.district.name,
      stateId: v.subDistrict.district.stateId,
      state: v.subDistrict.district.state.name,
      country: v.subDistrict.district.state.country.name,
    }
  };
}

module.exports = { search, autocomplete, getStates, getDistricts, getSubDistricts, getVillages, getVillage };

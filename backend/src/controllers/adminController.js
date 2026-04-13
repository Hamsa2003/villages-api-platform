const { PrismaClient } = require('@prisma/client');
const { successResponse, errorResponse, maskString } = require('../utils/helpers');

const prisma = new PrismaClient();

// ─── Dashboard Stats ───────────────────────────────────────────────────────────
async function getDashboardStats(req, res) {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const yesterday = new Date(today);
  yesterday.setDate(yesterday.getDate() - 1);

  const [
    totalVillages, totalUsers, activeUsers,
    todayLogs, yesterdayLogs, avgResponseTime,
    planDistribution
  ] = await Promise.all([
    prisma.village.count(),
    prisma.user.count({ where: { isAdmin: false } }),
    prisma.user.count({ where: { isAdmin: false, status: 'ACTIVE' } }),
    prisma.apiLog.count({ where: { createdAt: { gte: today } } }),
    prisma.apiLog.count({ where: { createdAt: { gte: yesterday, lt: today } } }),
    prisma.apiLog.aggregate({ _avg: { responseTime: true }, where: { createdAt: { gte: today } } }),
    prisma.user.groupBy({ by: ['planType'], _count: true, where: { isAdmin: false } }),
  ]);

  const pendingUsers = await prisma.user.count({ where: { status: 'PENDING_APPROVAL' } });

  return successResponse(res, {
    totalVillages,
    totalUsers,
    activeUsers,
    pendingUsers,
    todayRequests: todayLogs,
    yesterdayRequests: yesterdayLogs,
    requestChange: yesterdayLogs ? (((todayLogs - yesterdayLogs) / yesterdayLogs) * 100).toFixed(1) : 0,
    avgResponseTime: Math.round(avgResponseTime._avg.responseTime || 0),
    planDistribution: planDistribution.map(p => ({ plan: p.planType, count: p._count })),
  });
}

// ─── API Logs ──────────────────────────────────────────────────────────────────
async function getApiLogs(req, res) {
  const { page = 1, limit = 50, userId, endpoint, status, dateFrom, dateTo, minResponseTime } = req.query;
  const skip = (parseInt(page) - 1) * parseInt(limit);

  const where = {};
  if (userId) where.userId = parseInt(userId);
  if (endpoint) where.endpoint = { contains: endpoint };
  if (status) {
    const code = parseInt(status);
    if (code === 200) where.statusCode = { gte: 200, lt: 300 };
    else if (code === 400) where.statusCode = { gte: 400, lt: 500 };
    else if (code === 500) where.statusCode = { gte: 500 };
  }
  if (dateFrom || dateTo) {
    where.createdAt = {};
    if (dateFrom) where.createdAt.gte = new Date(dateFrom);
    if (dateTo) where.createdAt.lte = new Date(dateTo);
  }
  if (minResponseTime) where.responseTime = { gte: parseInt(minResponseTime) };

  const [logs, total] = await Promise.all([
    prisma.apiLog.findMany({
      where, skip, take: parseInt(limit),
      orderBy: { createdAt: 'desc' },
      include: { user: { select: { businessName: true, email: true } }, apiKey: { select: { key: true, name: true } } }
    }),
    prisma.apiLog.count({ where }),
  ]);

  const data = logs.map(l => ({
    id: l.id,
    timestamp: l.createdAt,
    apiKey: maskString(l.apiKey?.key || '', 4),
    keyName: l.apiKey?.name,
    businessName: l.user.businessName,
    endpoint: l.endpoint,
    method: l.method,
    statusCode: l.statusCode,
    responseTime: l.responseTime,
    ipAddress: maskString(l.ipAddress, 3),
  }));

  return successResponse(res, data, total, { page: parseInt(page), totalPages: Math.ceil(total / parseInt(limit)) });
}

// ─── Request Trends ────────────────────────────────────────────────────────────
async function getRequestTrends(req, res) {
  const { days = 30 } = req.query;
  const from = new Date();
  from.setDate(from.getDate() - parseInt(days));

  const logs = await prisma.apiLog.groupBy({
    by: ['createdAt'],
    _count: true,
    where: { createdAt: { gte: from } },
  });

  // Aggregate by day
  const byDay = {};
  logs.forEach(l => {
    const day = l.createdAt.toISOString().slice(0, 10);
    byDay[day] = (byDay[day] || 0) + l._count;
  });

  const data = Object.entries(byDay).map(([date, count]) => ({ date, count })).sort((a, b) => a.date.localeCompare(b.date));
  return successResponse(res, data, data.length);
}

// ─── Response Times ────────────────────────────────────────────────────────────
async function getResponseTimes(req, res) {
  const hours = 24;
  const from = new Date(Date.now() - hours * 3600 * 1000);

  const logs = await prisma.apiLog.findMany({
    where: { createdAt: { gte: from } },
    select: { responseTime: true, createdAt: true },
    orderBy: { createdAt: 'asc' },
  });

  // Group by hour
  const byHour = {};
  logs.forEach(l => {
    const hour = l.createdAt.toISOString().slice(0, 13);
    if (!byHour[hour]) byHour[hour] = [];
    byHour[hour].push(l.responseTime);
  });

  const data = Object.entries(byHour).map(([hour, times]) => {
    times.sort((a, b) => a - b);
    const p95 = times[Math.floor(times.length * 0.95)] || 0;
    const p99 = times[Math.floor(times.length * 0.99)] || 0;
    const avg = Math.round(times.reduce((a, b) => a + b, 0) / times.length);
    return { hour, avg, p95, p99 };
  });

  return successResponse(res, data, data.length);
}

// ─── User Management ───────────────────────────────────────────────────────────
async function getUsers(req, res) {
  const { page = 1, limit = 20, search, status, planType } = req.query;
  const skip = (parseInt(page) - 1) * parseInt(limit);

  const where = { isAdmin: false };
  if (status) where.status = status;
  if (planType) where.planType = planType;
  if (search) {
    where.OR = [
      { email: { contains: search, mode: 'insensitive' } },
      { businessName: { contains: search, mode: 'insensitive' } },
    ];
  }

  const [users, total] = await Promise.all([
    prisma.user.findMany({
      where, skip, take: parseInt(limit),
      orderBy: { createdAt: 'desc' },
      include: {
        _count: { select: { apiKeys: true, apiLogs: true } },
      }
    }),
    prisma.user.count({ where }),
  ]);

  const data = users.map(u => ({
    id: u.id, email: u.email, businessName: u.businessName,
    phone: u.phone, status: u.status, planType: u.planType,
    createdAt: u.createdAt, apiKeyCount: u._count.apiKeys, totalRequests: u._count.apiLogs,
  }));

  return successResponse(res, data, total, { page: parseInt(page), totalPages: Math.ceil(total / parseInt(limit)) });
}

async function getUser(req, res) {
  const user = await prisma.user.findUnique({
    where: { id: parseInt(req.params.id) },
    include: {
      apiKeys: true,
      stateAccess: { include: { state: true } },
      _count: { select: { apiLogs: true } },
    }
  });
  if (!user) return errorResponse(res, 404, 'NOT_FOUND', 'User not found');
  return successResponse(res, user);
}

async function approveUser(req, res) {
  const user = await prisma.user.update({ where: { id: parseInt(req.params.id) }, data: { status: 'ACTIVE' } });
  return successResponse(res, { id: user.id, status: user.status });
}

async function rejectUser(req, res) {
  const { reason } = req.body;
  const user = await prisma.user.update({
    where: { id: parseInt(req.params.id) },
    data: { status: 'REJECTED', notes: reason || 'Application rejected' },
  });
  return successResponse(res, { id: user.id, status: user.status });
}

async function suspendUser(req, res) {
  const user = await prisma.user.update({ where: { id: parseInt(req.params.id) }, data: { status: 'SUSPENDED' } });
  return successResponse(res, { id: user.id, status: user.status });
}

async function updatePlan(req, res) {
  const { planType } = req.body;
  if (!['FREE', 'PREMIUM', 'PRO', 'UNLIMITED'].includes(planType)) {
    return errorResponse(res, 400, 'INVALID_PLAN', 'Invalid plan type');
  }
  const user = await prisma.user.update({ where: { id: parseInt(req.params.id) }, data: { planType } });
  return successResponse(res, { id: user.id, planType: user.planType });
}

async function updateNotes(req, res) {
  const { notes } = req.body;
  const user = await prisma.user.update({ where: { id: parseInt(req.params.id) }, data: { notes } });
  return successResponse(res, { id: user.id, notes: user.notes });
}

async function deleteUser(req, res) {
  await prisma.user.delete({ where: { id: parseInt(req.params.id) } });
  return successResponse(res, { deleted: true });
}

// ─── State Access ──────────────────────────────────────────────────────────────
async function getUserStateAccess(req, res) {
  const access = await prisma.userStateAccess.findMany({
    where: { userId: parseInt(req.params.id) },
    include: { state: true },
  });
  return successResponse(res, access.map(a => ({ id: a.stateId, name: a.state.name, code: a.state.code })));
}

async function grantStateAccess(req, res) {
  const { stateIds, allStates } = req.body;
  const userId = parseInt(req.params.id);

  if (allStates) {
    await prisma.userStateAccess.deleteMany({ where: { userId } });
    const states = await prisma.state.findMany({ select: { id: true } });
    await prisma.userStateAccess.createMany({
      data: states.map(s => ({ userId, stateId: s.id })),
      skipDuplicates: true,
    });
  } else if (stateIds?.length) {
    await prisma.userStateAccess.createMany({
      data: stateIds.map(stateId => ({ userId, stateId })),
      skipDuplicates: true,
    });
  }
  return successResponse(res, { granted: true });
}

async function revokeStateAccess(req, res) {
  const { stateIds } = req.body;
  const userId = parseInt(req.params.id);

  if (stateIds?.length) {
    await prisma.userStateAccess.deleteMany({ where: { userId, stateId: { in: stateIds } } });
  } else {
    await prisma.userStateAccess.deleteMany({ where: { userId } });
  }
  return successResponse(res, { revoked: true });
}

// ─── Data Browser ──────────────────────────────────────────────────────────────
async function browseVillages(req, res) {
  const { stateId, districtId, subDistrictId, name, page = 1, limit = 500 } = req.query;
  const skip = (parseInt(page) - 1) * parseInt(limit);

  if (!stateId && !districtId && !subDistrictId) {
    return errorResponse(res, 400, 'MISSING_FILTER', 'At least one filter (stateId, districtId, or subDistrictId) is required');
  }

  const where = {};
  if (name) where.name = { contains: name, mode: 'insensitive' };
  if (subDistrictId) {
    where.subDistrictId = parseInt(subDistrictId);
  } else if (districtId) {
    where.subDistrict = { districtId: parseInt(districtId) };
  } else if (stateId) {
    where.subDistrict = { district: { stateId: parseInt(stateId) } };
  }

  const [villages, total] = await Promise.all([
    prisma.village.findMany({
      where, skip, take: Math.min(parseInt(limit), 10000),
      orderBy: { name: 'asc' },
      include: { subDistrict: { include: { district: { include: { state: true } } } } }
    }),
    prisma.village.count({ where }),
  ]);

  const data = villages.map(v => ({
    stateName: v.subDistrict.district.state.name,
    districtName: v.subDistrict.district.name,
    subDistrictName: v.subDistrict.name,
    villageCode: v.code,
    villageName: v.name,
  }));

  return successResponse(res, data, total, { page: parseInt(page), totalPages: Math.ceil(total / parseInt(limit)) });
}

async function getStates(req, res) {
  const states = await prisma.state.findMany({ orderBy: { name: 'asc' } });
  return successResponse(res, states, states.length);
}

module.exports = {
  getDashboardStats, getApiLogs, getRequestTrends, getResponseTimes,
  getUsers, getUser, approveUser, rejectUser, suspendUser, updatePlan, updateNotes, deleteUser,
  getUserStateAccess, grantStateAccess, revokeStateAccess,
  browseVillages, getStates,
};

const bcrypt = require('bcryptjs');
const { PrismaClient } = require('@prisma/client');
const { successResponse, errorResponse, generateApiKey, generateApiSecret, maskString, getPlanLimits } = require('../utils/helpers');

const prisma = new PrismaClient();

async function getDashboard(req, res) {
  const userId = req.user.id;
  const today = new Date(); today.setHours(0, 0, 0, 0);
  const monthStart = new Date(today.getFullYear(), today.getMonth(), 1);

  const user = await prisma.user.findUnique({
    where: { id: userId },
    include: { stateAccess: { include: { state: true } } }
  });

  const [todayLogs, monthLogs, avgResponse, successCount] = await Promise.all([
    prisma.apiLog.count({ where: { userId, createdAt: { gte: today } } }),
    prisma.apiLog.count({ where: { userId, createdAt: { gte: monthStart } } }),
    prisma.apiLog.aggregate({ _avg: { responseTime: true }, where: { userId, createdAt: { gte: new Date(Date.now() - 86400000) } } }),
    prisma.apiLog.count({ where: { userId, statusCode: { gte: 200, lt: 300 }, createdAt: { gte: today } } }),
  ]);

  const limits = getPlanLimits(user.planType);

  return successResponse(res, {
    user: { id: user.id, email: user.email, businessName: user.businessName, planType: user.planType, status: user.status },
    limits,
    usage: {
      todayRequests: todayLogs,
      monthRequests: monthLogs,
      avgResponseTime: Math.round(avgResponse._avg.responseTime || 0),
      successRate: todayLogs ? Math.round((successCount / todayLogs) * 100) : 100,
      remainingToday: Math.max(0, limits.daily - todayLogs),
    },
    stateAccess: user.stateAccess.map(s => ({ id: s.state.id, name: s.state.name, code: s.state.code })),
  });
}

async function getUsageChart(req, res) {
  const userId = req.user.id;
  const { days = 7 } = req.query;
  const from = new Date(Date.now() - parseInt(days) * 86400000);

  const logs = await prisma.apiLog.findMany({
    where: { userId, createdAt: { gte: from } },
    select: { createdAt: true, statusCode: true, endpoint: true },
  });

  const byDay = {};
  logs.forEach(l => {
    const day = l.createdAt.toISOString().slice(0, 10);
    if (!byDay[day]) byDay[day] = { date: day, total: 0, success: 0, errors: 0 };
    byDay[day].total++;
    if (l.statusCode >= 200 && l.statusCode < 300) byDay[day].success++;
    else byDay[day].errors++;
  });

  const data = Object.values(byDay).sort((a, b) => a.date.localeCompare(b.date));
  return successResponse(res, data, data.length);
}

async function getApiKeys(req, res) {
  const keys = await prisma.apiKey.findMany({
    where: { userId: req.user.id },
    include: { _count: { select: { apiLogs: true } } },
    orderBy: { createdAt: 'desc' },
  });

  const data = keys.map(k => ({
    id: k.id,
    name: k.name,
    key: maskString(k.key, 6),
    isActive: k.isActive,
    createdAt: k.createdAt,
    lastUsedAt: k.lastUsedAt,
    totalRequests: k._count.apiLogs,
    expiresAt: k.expiresAt,
  }));

  return successResponse(res, data, data.length);
}

async function createApiKey(req, res) {
  const userId = req.user.id;
  const { name } = req.body;
  if (!name?.trim()) return errorResponse(res, 400, 'MISSING_FIELDS', 'Key name is required');

  const activeCount = await prisma.apiKey.count({ where: { userId, isActive: true } });
  if (activeCount >= 5) return errorResponse(res, 400, 'LIMIT_REACHED', 'Maximum of 5 active API keys allowed');

  const key = generateApiKey();
  const secret = generateApiSecret();
  const secretHash = await bcrypt.hash(secret, 10);

  const apiKey = await prisma.apiKey.create({
    data: { name: name.trim(), key, secretHash, userId },
  });

  // Return secret ONLY once
  return res.status(201).json({
    success: true,
    data: {
      id: apiKey.id, name: apiKey.name, key: apiKey.key,
      secret, // shown only once!
      createdAt: apiKey.createdAt,
    },
    message: 'Store your secret securely — it will not be shown again.',
  });
}

async function revokeApiKey(req, res) {
  const key = await prisma.apiKey.findFirst({
    where: { id: parseInt(req.params.id), userId: req.user.id },
  });
  if (!key) return errorResponse(res, 404, 'NOT_FOUND', 'API key not found');

  await prisma.apiKey.update({ where: { id: key.id }, data: { isActive: false } });
  return successResponse(res, { revoked: true });
}

async function rotateSecret(req, res) {
  const key = await prisma.apiKey.findFirst({
    where: { id: parseInt(req.params.id), userId: req.user.id },
  });
  if (!key) return errorResponse(res, 404, 'NOT_FOUND', 'API key not found');

  const newSecret = generateApiSecret();
  const secretHash = await bcrypt.hash(newSecret, 10);
  await prisma.apiKey.update({ where: { id: key.id }, data: { secretHash } });

  return successResponse(res, { secret: newSecret }, null, { message: 'New secret will not be shown again.' });
}

module.exports = { getDashboard, getUsageChart, getApiKeys, createApiKey, revokeApiKey, rotateSecret };

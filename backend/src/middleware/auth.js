const jwt = require('jsonwebtoken');
const { PrismaClient } = require('@prisma/client');
const { cacheGet, cacheSet } = require('../utils/redis');
const { errorResponse } = require('../utils/helpers');

const prisma = new PrismaClient();

// ─── JWT Auth (for dashboard users) ──────────────────────────────────────────
async function requireAuth(req, res, next) {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader?.startsWith('Bearer ')) {
      return errorResponse(res, 401, 'UNAUTHORIZED', 'Missing or invalid Authorization header');
    }
    const token = authHeader.slice(7);
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.user = decoded;
    next();
  } catch (err) {
    return errorResponse(res, 401, 'INVALID_TOKEN', 'Token expired or invalid');
  }
}

// ─── Admin-only ───────────────────────────────────────────────────────────────
async function requireAdmin(req, res, next) {
  await requireAuth(req, res, async () => {
    if (!req.user.isAdmin) {
      return errorResponse(res, 403, 'FORBIDDEN', 'Admin access required');
    }
    next();
  });
}

// ─── API Key Auth (for B2B API consumers) ─────────────────────────────────────
async function requireApiKey(req, res, next) {
  res.locals.startTime = Date.now();
  const apiKey = req.headers['x-api-key'];
  if (!apiKey) {
    return errorResponse(res, 401, 'INVALID_API_KEY', 'X-API-Key header required');
  }

  // Check cache first
  const cacheKey = `apikey:${apiKey}`;
  let keyData = await cacheGet(cacheKey);

  if (!keyData) {
    const key = await prisma.apiKey.findUnique({
      where: { key: apiKey },
      include: { user: { include: { stateAccess: { include: { state: true } } } } },
    });

    if (!key || !key.isActive) {
      return errorResponse(res, 401, 'INVALID_API_KEY', 'API key not found or inactive');
    }
    if (key.expiresAt && key.expiresAt < new Date()) {
      return errorResponse(res, 401, 'KEY_EXPIRED', 'API key has expired');
    }
    if (key.user.status !== 'ACTIVE') {
      return errorResponse(res, 403, 'ACCOUNT_SUSPENDED', 'Account is not active');
    }

    keyData = {
      keyId: key.id,
      userId: key.userId,
      planType: key.user.planType,
      allowedStates: key.user.stateAccess.map(s => s.state.code),
      hasFullAccess: key.user.stateAccess.length === 0, // 0 = full access for admin
    };
    await cacheSet(cacheKey, keyData, 300); // 5 min cache
  }

  req.apiKeyData = keyData;
  next();
}

module.exports = { requireAuth, requireAdmin, requireApiKey };

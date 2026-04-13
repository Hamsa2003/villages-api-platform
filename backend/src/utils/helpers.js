const { v4: uuidv4 } = require('uuid');
const crypto = require('crypto');

function successResponse(res, data, count = null, meta = {}) {
  const response = {
    success: true,
    ...(count !== null && { count }),
    data,
    meta: {
      requestId: `req_${uuidv4().replace(/-/g, '').slice(0, 16)}`,
      responseTime: Date.now() - (res.locals.startTime || Date.now()),
      ...meta,
    },
  };
  return res.json(response);
}

function errorResponse(res, statusCode, errorCode, message) {
  return res.status(statusCode).json({
    success: false,
    error: errorCode,
    message,
  });
}

function generateApiKey() {
  return `ak_${crypto.randomBytes(16).toString('hex')}`;
}

function generateApiSecret() {
  return `as_${crypto.randomBytes(16).toString('hex')}`;
}

function maskString(str, visibleChars = 4) {
  if (!str || str.length <= visibleChars + 3) return str;
  return str.slice(0, visibleChars) + '****' + str.slice(-visibleChars);
}

function getPlanLimits(planType) {
  const limits = {
    FREE:      { daily: 5000,     burst: 100 },
    PREMIUM:   { daily: 50000,    burst: 500 },
    PRO:       { daily: 300000,   burst: 2000 },
    UNLIMITED: { daily: 1000000,  burst: 5000 },
  };
  return limits[planType] || limits.FREE;
}

module.exports = { successResponse, errorResponse, generateApiKey, generateApiSecret, maskString, getPlanLimits };

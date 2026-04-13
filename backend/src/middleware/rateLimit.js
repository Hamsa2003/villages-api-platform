const { incrWithExpire, cacheGet } = require('../utils/redis');
const { errorResponse, getPlanLimits } = require('../utils/helpers');

async function apiRateLimiter(req, res, next) {
  if (!req.apiKeyData) return next();

  const { keyId, planType } = req.apiKeyData;
  const limits = getPlanLimits(planType);
  const today = new Date().toISOString().slice(0, 10); // YYYY-MM-DD
  const dailyKey = `rate:daily:${keyId}:${today}`;

  const count = await incrWithExpire(dailyKey, 86400);

  // Set rate limit headers
  res.set({
    'X-RateLimit-Limit': limits.daily,
    'X-RateLimit-Remaining': Math.max(0, limits.daily - count),
    'X-RateLimit-Reset': getNextMidnightUTC(),
  });

  if (count > limits.daily) {
    return errorResponse(res, 429, 'RATE_LIMITED', `Daily quota of ${limits.daily} requests exceeded`);
  }

  next();
}

function getNextMidnightUTC() {
  const now = new Date();
  const midnight = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + 1));
  return Math.floor(midnight.getTime() / 1000);
}

module.exports = { apiRateLimiter };

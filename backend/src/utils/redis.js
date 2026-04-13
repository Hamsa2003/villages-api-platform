const Redis = require('ioredis');
const logger = require('./logger');

let redis = null;
let redisDisabled = false;

function getRedisUrl() {
  const rawUrl = process.env.REDIS_URL;
  if (!rawUrl) return null;

  // Upstash requires TLS. If the pasted URL uses redis://, upgrade it automatically.
  if (rawUrl.startsWith('redis://') && rawUrl.includes('upstash.io')) {
    return rawUrl.replace('redis://', 'rediss://');
  }

  return rawUrl;
}

function getRedis() {
  if (redisDisabled) return null;

  if (!redis) {
    const redisUrl = getRedisUrl();
    if (!redisUrl) {
      logger.warn('REDIS_URL not set - caching/rate limiting disabled');
      return null;
    }

    redis = new Redis(redisUrl, {
      lazyConnect: true,
      connectTimeout: 3000,
      commandTimeout: 3000,
      maxRetriesPerRequest: 1,
      enableReadyCheck: false,
      retryStrategy: () => null,
    });

    redis.on('error', (err) => {
      logger.error('Redis error:', err.message);
      redisDisabled = true;
      redis = null;
    });

    redis.on('connect', () => logger.info('Redis connected'));
  }

  return redis;
}

async function cacheGet(key) {
  const client = getRedis();
  if (!client) return null;
  try {
    const val = await client.get(key);
    return val ? JSON.parse(val) : null;
  } catch {
    return null;
  }
}

async function cacheSet(key, value, ttlSeconds = 3600) {
  const client = getRedis();
  if (!client) return;
  try {
    await client.setex(key, ttlSeconds, JSON.stringify(value));
  } catch (err) {
    logger.error('Cache set error:', err.message);
  }
}

async function cacheDel(key) {
  const client = getRedis();
  if (!client) return;
  try {
    await client.del(key);
  } catch (err) {
    logger.error('Cache del error:', err.message);
  }
}

async function incrWithExpire(key, ttlSeconds = 86400) {
  const client = getRedis();
  if (!client) return 0;
  try {
    const count = await client.incr(key);
    if (count === 1) await client.expire(key, ttlSeconds);
    return count;
  } catch {
    return 0;
  }
}

module.exports = { getRedis, cacheGet, cacheSet, cacheDel, incrWithExpire };

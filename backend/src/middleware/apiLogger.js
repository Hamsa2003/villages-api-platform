const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

function apiLogger(req, res, next) {
  const startTime = Date.now();

  res.on('finish', async () => {
    if (!req.apiKeyData) return;
    const responseTime = Date.now() - startTime;
    try {
      await prisma.apiLog.create({
        data: {
          apiKeyId:    req.apiKeyData.keyId,
          userId:      req.apiKeyData.userId,
          endpoint:    req.path,
          method:      req.method,
          statusCode:  res.statusCode,
          responseTime,
          ipAddress:   (req.headers['x-forwarded-for'] || req.ip || '').toString().split(',')[0].trim(),
          userAgent:   req.headers['user-agent'] || '',
        },
      });
    } catch (err) {
      // Non-fatal: don't block response
    }
  });
  next();
}

module.exports = { apiLogger };

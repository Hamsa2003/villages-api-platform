const logger = require('../utils/logger');

function errorHandler(err, req, res, next) {
  logger.error('Unhandled error:', { message: err.message, stack: err.stack, url: req.url });

  if (err.name === 'PrismaClientKnownRequestError') {
    return res.status(400).json({ success: false, error: 'DATABASE_ERROR', message: 'Database constraint violation' });
  }
  if (err.name === 'JsonWebTokenError') {
    return res.status(401).json({ success: false, error: 'INVALID_TOKEN', message: 'Invalid token' });
  }

  const status = err.status || err.statusCode || 500;
  res.status(status).json({
    success: false,
    error: 'INTERNAL_ERROR',
    message: process.env.NODE_ENV === 'production' ? 'Internal server error' : err.message,
  });
}

// Async wrapper to catch async errors
function asyncHandler(fn) {
  return (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);
}

module.exports = { errorHandler, asyncHandler };

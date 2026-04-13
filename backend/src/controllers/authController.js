const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { PrismaClient } = require('@prisma/client');
const { errorResponse, successResponse } = require('../utils/helpers');
const { requireAuth } = require('../middleware/auth');

const prisma = new PrismaClient();

async function login(req, res) {
  const { email, password } = req.body;
  if (!email || !password) return errorResponse(res, 400, 'MISSING_FIELDS', 'Email and password required');

  const user = await prisma.user.findUnique({ where: { email: email.toLowerCase() } });
  if (!user) return errorResponse(res, 401, 'INVALID_CREDENTIALS', 'Invalid email or password');

  const valid = await bcrypt.compare(password, user.passwordHash);
  if (!valid) return errorResponse(res, 401, 'INVALID_CREDENTIALS', 'Invalid email or password');

  if (user.status === 'PENDING_APPROVAL') return errorResponse(res, 403, 'PENDING_APPROVAL', 'Account awaiting admin approval');
  if (user.status === 'SUSPENDED') return errorResponse(res, 403, 'SUSPENDED', 'Account has been suspended');
  if (user.status === 'REJECTED') return errorResponse(res, 403, 'REJECTED', 'Account application was rejected');

  const token = jwt.sign(
    { id: user.id, email: user.email, isAdmin: user.isAdmin, planType: user.planType },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || '24h' }
  );

  return successResponse(res, {
    token,
    user: {
      id: user.id,
      email: user.email,
      businessName: user.businessName,
      planType: user.planType,
      isAdmin: user.isAdmin,
      status: user.status,
    }
  });
}

async function register(req, res) {
  const { email, password, businessName, phone, gstNumber } = req.body;

  if (!email || !password || !businessName || !phone) {
    return errorResponse(res, 400, 'MISSING_FIELDS', 'Email, password, business name, and phone are required');
  }
  // No free email providers
  const freeProviders = ['gmail.com','yahoo.com','hotmail.com','outlook.com','yopmail.com'];
  const domain = email.split('@')[1]?.toLowerCase();
  if (freeProviders.includes(domain)) {
    return errorResponse(res, 400, 'BUSINESS_EMAIL_REQUIRED', 'Please use a business email address');
  }

  const existing = await prisma.user.findUnique({ where: { email: email.toLowerCase() } });
  if (existing) return errorResponse(res, 409, 'EMAIL_EXISTS', 'An account with this email already exists');

  if (password.length < 8) return errorResponse(res, 400, 'WEAK_PASSWORD', 'Password must be at least 8 characters');

  const passwordHash = await bcrypt.hash(password, 12);
  const user = await prisma.user.create({
    data: {
      email: email.toLowerCase(),
      passwordHash,
      businessName,
      phone,
      gstNumber: gstNumber || null,
      status: 'PENDING_APPROVAL',
      planType: 'FREE',
    }
  });

  return res.status(201).json({
    success: true,
    message: 'Registration successful. Your account is pending admin approval.',
    data: { id: user.id, email: user.email, status: user.status }
  });
}

async function getMe(req, res) {
  const authHeader = req.headers.authorization;
  if (!authHeader?.startsWith('Bearer ')) return errorResponse(res, 401, 'UNAUTHORIZED', 'Missing token');

  const token = authHeader.slice(7);
  const decoded = jwt.verify(token, process.env.JWT_SECRET);

  const user = await prisma.user.findUnique({
    where: { id: decoded.id },
    include: {
      stateAccess: { include: { state: true } },
      apiKeys: { where: { isActive: true }, select: { id: true, name: true, key: true, createdAt: true, lastUsedAt: true } },
    }
  });
  if (!user) return errorResponse(res, 404, 'NOT_FOUND', 'User not found');

  return successResponse(res, {
    id: user.id,
    email: user.email,
    businessName: user.businessName,
    phone: user.phone,
    planType: user.planType,
    status: user.status,
    isAdmin: user.isAdmin,
    stateAccess: user.stateAccess.map(s => ({ id: s.state.id, name: s.state.name, code: s.state.code })),
    apiKeys: user.apiKeys,
  });
}

module.exports = { login, register, getMe };

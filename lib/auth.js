const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');

const JWT_SECRET = process.env.JWT_SECRET || 'dev-secret-change-in-production';
const TOKEN_TTL = '7d';

class HttpError extends Error {
  constructor(statusCode, message) {
    super(message);
    this.statusCode = statusCode;
  }
}

function signToken(user) {
  return jwt.sign({ sub: user.id, email: user.email, role: user.role }, JWT_SECRET, {
    expiresIn: TOKEN_TTL,
  });
}

function hashPassword(password) {
  return bcrypt.hash(password, 10);
}

function comparePassword(password, hash) {
  return bcrypt.compare(password, hash);
}

function getAuthUser(request) {
  const header = request.headers.get('authorization') || '';
  const [scheme, token] = header.split(' ');
  if (scheme !== 'Bearer' || !token) {
    throw new HttpError(401, 'Missing or invalid Authorization header');
  }
  try {
    const payload = jwt.verify(token, JWT_SECRET);
    return { id: payload.sub, email: payload.email, role: payload.role };
  } catch {
    throw new HttpError(401, 'Invalid or expired token');
  }
}

function requireRole(user, ...roles) {
  if (!roles.includes(user.role)) {
    throw new HttpError(403, 'Forbidden: insufficient role');
  }
}

module.exports = { HttpError, signToken, hashPassword, comparePassword, getAuthUser, requireRole, JWT_SECRET };

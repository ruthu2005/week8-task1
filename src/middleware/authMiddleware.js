import jwt from 'jsonwebtoken';
import { tokenBlacklist } from '../config/tokenBlacklist.js';

const DEFAULT_SECRET = 'student_placement_tracker_jwt_secret_key_week8_task1_dev_only';

export const getJwtSecret = () => process.env.JWT_SECRET || DEFAULT_SECRET;
export const getJwtExpiresIn = () => process.env.JWT_EXPIRES_IN || '1h';

/**
 * Generate a signed JSON Web Token for an authenticated user.
 */
export const generateToken = (user, options = {}) => {
  const payload = {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role || 'student'
  };

  return jwt.sign(payload, getJwtSecret(), {
    algorithm: 'HS256',
    expiresIn: options.expiresIn || getJwtExpiresIn()
  });
};

/**
 * Verify a raw JWT string against signature, expiration, and revocation list.
 * Returns the decoded payload or throws a structured error.
 */
export const verifyJwtToken = (token) => {
  if (!token || typeof token !== 'string' || !token.trim()) {
    const err = new Error('Token string is missing or empty.');
    err.code = 'EMPTY_TOKEN';
    throw err;
  }

  const trimmed = token.trim();
  if (tokenBlacklist.isBlacklisted(trimmed)) {
    const err = new Error('Token has been revoked or logged out. Please log in again.');
    err.code = 'TOKEN_REVOKED';
    throw err;
  }

  return jwt.verify(trimmed, getJwtSecret());
};

/**
 * Express Middleware: Authenticate Requests via JWT Bearer Token
 * Protects private API endpoints by verifying the `Authorization: Bearer <token>` header.
 */
export const verifyToken = (req, res, next) => {
  const authHeader = req.headers.authorization || req.headers.Authorization;

  if (!authHeader) {
    return res.status(401).json({
      success: false,
      error: 'MissingToken',
      message: 'Access denied. No Authorization header provided.'
    });
  }

  if (!authHeader.startsWith('Bearer ')) {
    return res.status(401).json({
      success: false,
      error: 'InvalidTokenFormat',
      message: 'Invalid Authorization header format. Expected "Bearer <token>".'
    });
  }

  const token = authHeader.slice(7).trim();
  if (!token) {
    return res.status(401).json({
      success: false,
      error: 'EmptyToken',
      message: 'Access denied. Bearer token is empty.'
    });
  }

  try {
    const decoded = verifyJwtToken(token);

    req.user = {
      id: decoded.id,
      name: decoded.name,
      email: decoded.email,
      role: decoded.role || 'student'
    };
    req.token = token;
    req.tokenIat = decoded.iat;
    req.tokenExp = decoded.exp;

    return next();
  } catch (error) {
    if (error.code === 'TOKEN_REVOKED') {
      return res.status(401).json({
        success: false,
        error: 'TokenRevoked',
        message: error.message
      });
    }

    if (error.name === 'TokenExpiredError') {
      return res.status(401).json({
        success: false,
        error: 'TokenExpiredError',
        message: 'Token has expired. Please log in again.',
        expiredAt: error.expiredAt
      });
    }

    if (error.name === 'JsonWebTokenError' || error.name === 'NotBeforeError') {
      return res.status(401).json({
        success: false,
        error: error.name,
        message: 'Invalid or tampered token. Authentication failed.'
      });
    }

    return res.status(401).json({
      success: false,
      error: 'AuthenticationFailed',
      message: 'Token verification failed.'
    });
  }
};

export const authenticate = verifyToken;
export default verifyToken;


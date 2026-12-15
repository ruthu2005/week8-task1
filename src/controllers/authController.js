import User, { ROLES, sanitizeUser } from '../models/User.js';
import {
  generateToken,
  getJwtExpiresIn,
  verifyJwtToken
} from '../middleware/authMiddleware.js';
import { tokenBlacklist } from '../config/tokenBlacklist.js';

const EMAIL_REGEX = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;

const isValidEmail = (email) =>
  typeof email === 'string' && EMAIL_REGEX.test(email.trim());

const buildVerificationResponse = (decoded) => {
  const nowSec = Math.floor(Date.now() / 1000);
  const remainingSeconds = decoded.exp ? Math.max(0, decoded.exp - nowSec) : null;

  return {
    success: true,
    valid: true,
    message: 'Token is valid and active.',
    claims: {
      id: decoded.id,
      name: decoded.name,
      email: decoded.email,
      role: decoded.role
    },
    issuedAt: decoded.iat ? new Date(decoded.iat * 1000).toISOString() : null,
    expiresAt: decoded.exp ? new Date(decoded.exp * 1000).toISOString() : null,
    remainingSeconds
  };
};

/**
 * POST /api/auth/register
 * Register a new user, hash password with bcrypt, and issue a signed JWT.
 */
export const register = async (req, res) => {
  try {
    const { name, email, password, role, department } = req.body || {};

    if (!name || typeof name !== 'string' || name.trim().length < 2) {
      return res.status(400).json({
        success: false,
        message: 'Name is required and must be at least 2 characters long.',
        field: 'name'
      });
    }

    if (!isValidEmail(email)) {
      return res.status(400).json({
        success: false,
        message: 'A valid email address is required.',
        field: 'email'
      });
    }

    if (!password || typeof password !== 'string' || password.length < 8) {
      return res.status(400).json({
        success: false,
        message: 'Password is required and must be at least 8 characters long.',
        field: 'password'
      });
    }

    const existingUser = await User.findByEmail(email);
    if (existingUser) {
      return res.status(409).json({
        success: false,
        message: 'An account with this email already exists.',
        field: 'email'
      });
    }

    // Restrict public registration to non-privileged roles
    const allowedPublicRoles = [ROLES.STUDENT, ROLES.RECRUITER];
    const assignedRole = allowedPublicRoles.includes(role) ? role : ROLES.STUDENT;

    const user = await User.create({
      name,
      email,
      password,
      role: assignedRole,
      department
    });

    const token = generateToken(user);

    return res.status(201).json({
      success: true,
      message: 'User registered successfully.',
      token,
      tokenType: 'Bearer',
      expiresIn: getJwtExpiresIn(),
      user: sanitizeUser(user)
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Internal server error during registration.',
      error: error.message
    });
  }
};

/**
 * POST /api/auth/login
 * Authenticate an existing user and issue a signed JWT.
 */
export const login = async (req, res) => {
  try {
    const { email, password } = req.body || {};

    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: 'Both email and password are required.'
      });
    }

    const user = await User.findByEmail(email);
    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password.'
      });
    }

    const isPasswordValid = await User.comparePassword(password, user.password);
    if (!isPasswordValid) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password.'
      });
    }

    const token = generateToken(user);

    return res.status(200).json({
      success: true,
      message: 'Login successful.',
      token,
      tokenType: 'Bearer',
      expiresIn: getJwtExpiresIn(),
      user: sanitizeUser(user)
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Internal server error during login.',
      error: error.message
    });
  }
};

/**
 * GET /api/auth/verify (Protected via verifyToken middleware)
 * Confirm active JWT validity and return decoded claims & TTL.
 */
export const verifyTokenStatus = (req, res) => {
  return res.status(200).json(
    buildVerificationResponse({
      ...req.user,
      iat: req.tokenIat,
      exp: req.tokenExp
    })
  );
};

/**
 * POST /api/auth/verify
 * Verify a JWT supplied in either `Authorization: Bearer <token>` or JSON body `{ token }`.
 */
export const verifyTokenPayload = (req, res) => {
  const authHeader = req.headers.authorization || req.headers.Authorization;
  let token = req.body?.token;

  if (!token && authHeader && authHeader.startsWith('Bearer ')) {
    token = authHeader.slice(7).trim();
  }

  if (!token || typeof token !== 'string' || !token.trim()) {
    return res.status(400).json({
      success: false,
      valid: false,
      error: 'MissingToken',
      message: 'Provide a JWT in the request body ({ "token": "..." }) or Authorization Bearer header.'
    });
  }

  try {
    const decoded = verifyJwtToken(token);
    return res.status(200).json(buildVerificationResponse(decoded));
  } catch (error) {
    return res.status(401).json({
      success: false,
      valid: false,
      error: error.code || error.name || 'InvalidToken',
      message:
        error.name === 'TokenExpiredError'
          ? 'Token has expired. Please log in again.'
          : error.code === 'TOKEN_REVOKED'
            ? error.message
            : 'Invalid or tampered token.'
    });
  }
};

/**
 * GET /api/auth/profile & GET /api/auth/me (Protected)
 * Retrieve the currently authenticated user's profile.
 */
export const getProfile = async (req, res) => {
  try {
    const user = await User.findById(req.user.id);
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'Authenticated user profile not found.'
      });
    }

    return res.status(200).json({
      success: true,
      message: 'User profile retrieved successfully.',
      user: sanitizeUser(user)
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Failed to retrieve user profile.',
      error: error.message
    });
  }
};

/**
 * POST /api/auth/logout (Protected)
 * Revoke the active JWT by adding it to the blacklist store.
 */
export const logout = (req, res) => {
  tokenBlacklist.add(req.token, req.tokenExp);

  return res.status(200).json({
    success: true,
    message: 'Logout successful. Token has been revoked and can no longer be used.'
  });
};


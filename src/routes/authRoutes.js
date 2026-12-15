import express from 'express';
import {
  register,
  login,
  verifyTokenStatus,
  verifyTokenPayload,
  getProfile,
  logout
} from '../controllers/authController.js';
import { verifyToken } from '../middleware/authMiddleware.js';

const router = express.Router();

// Public authentication endpoints
router.post('/register', register);
router.post('/login', login);
router.post('/verify', verifyTokenPayload);

// Protected authentication endpoints (valid JWT required)
router.get('/verify', verifyToken, verifyTokenStatus);
router.get('/profile', verifyToken, getProfile);
router.get('/me', verifyToken, getProfile);
router.post('/logout', verifyToken, logout);

export default router;


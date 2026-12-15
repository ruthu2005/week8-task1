import express from 'express';
import {
  getAllStudents,
  getPlacementStats,
  getStudentById,
  createStudent,
  updateStudent,
  deleteStudent
} from '../controllers/studentController.js';
import { verifyToken } from '../middleware/authMiddleware.js';

const router = express.Router();

// Secure all student placement endpoints with JWT authentication middleware
router.use(verifyToken);

router.get('/', getAllStudents);
router.get('/stats', getPlacementStats);
router.get('/:id', getStudentById);
router.post('/', createStudent);
router.put('/:id', updateStudent);
router.delete('/:id', deleteStudent);

export default router;


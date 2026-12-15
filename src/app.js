import express from 'express';
import cors from 'cors';
import path from 'path';
import { fileURLToPath } from 'url';
import authRoutes from './routes/authRoutes.js';
import studentRoutes from './routes/studentRoutes.js';
import { notFoundHandler, errorHandler } from './middleware/errorHandler.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();

// Global Middleware
app.use(cors());
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true }));

// Static Interactive API Testbench
app.use(express.static(path.join(__dirname, '..', 'public')));

// Health Check Endpoint (Public)
app.get('/api/health', (req, res) => {
  res.status(200).json({
    success: true,
    status: 'healthy',
    service: 'student-placement-tracker-jwt-auth',
    timestamp: new Date().toISOString(),
    endpoints: {
      public: [
        'GET /api/health',
        'POST /api/auth/register',
        'POST /api/auth/login',
        'POST /api/auth/verify'
      ],
      protected: [
        'GET /api/auth/verify',
        'GET /api/auth/profile',
        'GET /api/auth/me',
        'POST /api/auth/logout',
        'GET /api/students',
        'GET /api/students/stats',
        'GET /api/students/:id',
        'POST /api/students',
        'PUT /api/students/:id',
        'DELETE /api/students/:id'
      ]
    }
  });
});

// Root API Info
app.get('/api', (req, res) => {
  res.status(200).json({
    success: true,
    message: 'Student Placement Tracker — JWT Authentication API',
    version: '1.0.0',
    authScheme: 'Bearer <JWT>'
  });
});

// Mount Routers
app.use('/api/auth', authRoutes);
app.use('/api/students', studentRoutes);

// 404 & Centralized Error Handlers
app.use(notFoundHandler);
app.use(errorHandler);

export default app;


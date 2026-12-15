import dotenv from 'dotenv';
import app from './src/app.js';

dotenv.config();

const PORT = process.env.PORT || 5000;

const server = app.listen(PORT, () => {
  console.log('=======================================================');
  console.log(`Student Placement Tracker JWT Auth API running on port ${PORT}`);
  console.log(`Testbench UI : http://localhost:${PORT}/`);
  console.log(`Health Check : http://localhost:${PORT}/api/health`);
  console.log(`Auth Routes  : http://localhost:${PORT}/api/auth/*`);
  console.log(`Protected API: http://localhost:${PORT}/api/students/*`);
  console.log('=======================================================');
});

export default server;


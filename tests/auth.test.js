import { describe, it, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import jwt from 'jsonwebtoken';
import app from '../src/app.js';
import User from '../src/models/User.js';
import { resetStore } from '../src/data/store.js';
import { tokenBlacklist } from '../src/config/tokenBlacklist.js';
import { getJwtSecret } from '../src/middleware/authMiddleware.js';

describe('Week 8 Task 1 — JWT Authentication & Protected API Suite', () => {
  const sampleUser = {
    name: 'Aarav Sharma',
    email: 'aarav.sharma@example.com',
    password: 'StrongPassword123!',
    role: 'student',
    department: 'Computer Science'
  };

  beforeEach(() => {
    resetStore();
    tokenBlacklist.clear();
  });

  // ===========================================================================
  // 1. User Registration (POST /api/auth/register)
  // ===========================================================================
  describe('POST /api/auth/register', () => {
    it('registers a new user, hashes password with bcrypt, and returns a valid JWT', async () => {
      const res = await request(app).post('/api/auth/register').send(sampleUser);

      assert.equal(res.status, 201);
      assert.equal(res.body.success, true);
      assert.equal(res.body.tokenType, 'Bearer');
      assert.ok(res.body.token);
      assert.equal(res.body.user.email, sampleUser.email);
      assert.equal(res.body.user.name, sampleUser.name);
      assert.equal(res.body.user.role, 'student');
      assert.equal(res.body.user.password, undefined, 'Password must never be returned');

      // Verify JWT signature and claims
      const decoded = jwt.verify(res.body.token, getJwtSecret());
      assert.equal(decoded.email, sampleUser.email);
      assert.equal(decoded.id, res.body.user.id);

      // Verify stored password is bcrypt-hashed
      const storedUser = await User.findByEmail(sampleUser.email);
      assert.ok(storedUser);
      assert.notEqual(storedUser.password, sampleUser.password);
      assert.ok(storedUser.password.startsWith('$2'));
    });

    it('rejects duplicate email registration with 409 Conflict', async () => {
      await request(app).post('/api/auth/register').send(sampleUser);
      const res = await request(app).post('/api/auth/register').send(sampleUser);

      assert.equal(res.status, 409);
      assert.equal(res.body.success, false);
      assert.match(res.body.message, /already exists/i);
    });

    it('rejects invalid input (short name, invalid email, short password)', async () => {
      const shortName = await request(app)
        .post('/api/auth/register')
        .send({ name: 'A', email: 'ok@example.com', password: 'Password123!' });
      assert.equal(shortName.status, 400);

      const badEmail = await request(app)
        .post('/api/auth/register')
        .send({ name: 'Valid Name', email: 'not-an-email', password: 'Password123!' });
      assert.equal(badEmail.status, 400);

      const shortPass = await request(app)
        .post('/api/auth/register')
        .send({ name: 'Valid Name', email: 'ok@example.com', password: '123' });
      assert.equal(shortPass.status, 400);
    });

    it('prevents privilege escalation to admin via public registration', async () => {
      const res = await request(app)
        .post('/api/auth/register')
        .send({ ...sampleUser, role: 'admin' });

      assert.equal(res.status, 201);
      assert.equal(res.body.user.role, 'student');
    });
  });

  // ===========================================================================
  // 2. User Login (POST /api/auth/login)
  // ===========================================================================
  describe('POST /api/auth/login', () => {
    beforeEach(async () => {
      await request(app).post('/api/auth/register').send(sampleUser);
    });

    it('authenticates valid credentials and issues a signed JWT', async () => {
      const res = await request(app).post('/api/auth/login').send({
        email: sampleUser.email,
        password: sampleUser.password
      });

      assert.equal(res.status, 200);
      assert.equal(res.body.success, true);
      assert.ok(res.body.token);
      assert.equal(res.body.user.email, sampleUser.email);
      assert.equal(res.body.user.password, undefined);
    });

    it('rejects incorrect password or unknown email with 401 Unauthorized', async () => {
      const wrongPwd = await request(app).post('/api/auth/login').send({
        email: sampleUser.email,
        password: 'WrongPassword!'
      });
      assert.equal(wrongPwd.status, 401);
      assert.equal(wrongPwd.body.success, false);

      const unknownUser = await request(app).post('/api/auth/login').send({
        email: 'nobody@example.com',
        password: sampleUser.password
      });
      assert.equal(unknownUser.status, 401);
      assert.equal(unknownUser.body.success, false);
    });

    it('rejects missing login fields with 400 Bad Request', async () => {
      const res = await request(app).post('/api/auth/login').send({ email: sampleUser.email });
      assert.equal(res.status, 400);
    });
  });

  // ===========================================================================
  // 3. Token Verification & Middleware Guards
  // ===========================================================================
  describe('JWT Verification Middleware & /api/auth/verify', () => {
    let validToken;

    beforeEach(async () => {
      const res = await request(app).post('/api/auth/register').send(sampleUser);
      validToken = res.body.token;
    });

    it('verifies a valid Bearer token via GET /api/auth/verify', async () => {
      const res = await request(app)
        .get('/api/auth/verify')
        .set('Authorization', `Bearer ${validToken}`);

      assert.equal(res.status, 200);
      assert.equal(res.body.success, true);
      assert.equal(res.body.valid, true);
      assert.equal(res.body.claims.email, sampleUser.email);
      assert.ok(res.body.remainingSeconds > 0);
    });

    it('verifies a valid token via POST /api/auth/verify body', async () => {
      const res = await request(app)
        .post('/api/auth/verify')
        .send({ token: validToken });

      assert.equal(res.status, 200);
      assert.equal(res.body.valid, true);
      assert.equal(res.body.claims.email, sampleUser.email);
    });

    it('rejects missing, malformed, tampered, and expired tokens with 401', async () => {
      const missing = await request(app).get('/api/auth/verify');
      assert.equal(missing.status, 401);
      assert.equal(missing.body.error, 'MissingToken');

      const malformed = await request(app)
        .get('/api/auth/verify')
        .set('Authorization', `Token ${validToken}`);
      assert.equal(malformed.status, 401);
      assert.equal(malformed.body.error, 'InvalidTokenFormat');

      const tampered = await request(app)
        .get('/api/auth/verify')
        .set('Authorization', `Bearer ${validToken}tampered`);
      assert.equal(tampered.status, 401);
      assert.equal(tampered.body.error, 'JsonWebTokenError');

      const expiredToken = jwt.sign(
        { id: 'u1', email: sampleUser.email, role: 'student' },
        getJwtSecret(),
        { expiresIn: -10 }
      );
      const expired = await request(app)
        .get('/api/auth/verify')
        .set('Authorization', `Bearer ${expiredToken}`);
      assert.equal(expired.status, 401);
      assert.equal(expired.body.error, 'TokenExpiredError');
    });
  });

  // ===========================================================================
  // 4. Protected Student Placement API Routes & Logout Revocation
  // ===========================================================================
  describe('Protected Routes (/api/auth/profile, /api/students/*) & Logout', () => {
    let token;

    beforeEach(async () => {
      const res = await request(app).post('/api/auth/register').send(sampleUser);
      token = res.body.token;
    });

    it('blocks unauthenticated access to all /api/students endpoints with 401', async () => {
      const listRes = await request(app).get('/api/students');
      assert.equal(listRes.status, 401);

      const statsRes = await request(app).get('/api/students/stats');
      assert.equal(statsRes.status, 401);

      const createRes = await request(app)
        .post('/api/students')
        .send({ name: 'Test' });
      assert.equal(createRes.status, 401);
    });

    it('grants access to /api/auth/profile and /api/students CRUD with valid JWT', async () => {
      const profileRes = await request(app)
        .get('/api/auth/profile')
        .set('Authorization', `Bearer ${token}`);
      assert.equal(profileRes.status, 200);
      assert.equal(profileRes.body.user.email, sampleUser.email);

      const listRes = await request(app)
        .get('/api/students?department=Computer%20Science')
        .set('Authorization', `Bearer ${token}`);
      assert.equal(listRes.status, 200);
      assert.equal(listRes.body.success, true);
      assert.ok(listRes.body.data.length >= 1);

      const statsRes = await request(app)
        .get('/api/students/stats')
        .set('Authorization', `Bearer ${token}`);
      assert.equal(statsRes.status, 200);
      assert.ok(statsRes.body.data.totalStudents >= 5);

      const createRes = await request(app)
        .post('/api/students')
        .set('Authorization', `Bearer ${token}`)
        .send({
          name: 'Meera Iyer',
          rollNumber: 'CS2026-088',
          email: 'meera.iyer@college.edu',
          department: 'Computer Science',
          cgpa: 9.05,
          placementStatus: 'Placed',
          company: 'CloudNova',
          roleOffered: 'SDE-1',
          packageOffered: 18.0,
          skills: ['Node.js', 'Express']
        });
      assert.equal(createRes.status, 201);
      const createdId = createRes.body.data.id;

      const updateRes = await request(app)
        .put(`/api/students/${createdId}`)
        .set('Authorization', `Bearer ${token}`)
        .send({ packageOffered: 19.5 });
      assert.equal(updateRes.status, 200);
      assert.equal(updateRes.body.data.packageOffered, 19.5);

      const deleteRes = await request(app)
        .delete(`/api/students/${createdId}`)
        .set('Authorization', `Bearer ${token}`);
      assert.equal(deleteRes.status, 200);
    });

    it('invalidates token upon logout and rejects subsequent protected requests', async () => {
      const logoutRes = await request(app)
        .post('/api/auth/logout')
        .set('Authorization', `Bearer ${token}`);
      assert.equal(logoutRes.status, 200);
      assert.equal(logoutRes.body.success, true);

      const profileAfterLogout = await request(app)
        .get('/api/auth/profile')
        .set('Authorization', `Bearer ${token}`);
      assert.equal(profileAfterLogout.status, 401);
      assert.equal(profileAfterLogout.body.error, 'TokenRevoked');

      const studentsAfterLogout = await request(app)
        .get('/api/students')
        .set('Authorization', `Bearer ${token}`);
      assert.equal(studentsAfterLogout.status, 401);
      assert.equal(studentsAfterLogout.body.error, 'TokenRevoked');
    });
  });
});


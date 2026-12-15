# Week 8 · Task 1: Implement User Authentication with JWT

> **Student Placement Tracker — Node.js & Express Backend with JSON Web Token (JWT) Authentication**

Integrates **JSON Web Token (JWT)** authentication into the Student Placement Tracker Node.js + Express backend, providing user registration, login, token verification, logout revocation, and JWT-protected placement API endpoints.

---

## Deliverables Implemented

1. **User Registration & Login Endpoints** (`src/controllers/authController.js`, `src/routes/authRoutes.js`)
   - `POST /api/auth/register` — validates user input, hashes passwords with `bcryptjs` (10 salt rounds), and returns a signed JWT.
   - `POST /api/auth/login` — verifies credentials against bcrypt hashes and returns a signed JWT.
   - `GET /api/auth/verify` & `POST /api/auth/verify` — validates active JWTs and returns decoded claims and remaining TTL.
   - `GET /api/auth/profile` & `GET /api/auth/me` — returns the authenticated user's profile.
   - `POST /api/auth/logout` — revokes the active JWT in the server-side blacklist store.

2. **JWT Generation & Verification Middleware** (`src/middleware/authMiddleware.js`)
   - `generateToken(user, options)` — signs `HS256` JWTs with user claims (`id`, `name`, `email`, `role`) and configurable expiration (`JWT_EXPIRES_IN`).
   - `verifyToken` (`authenticate`) — extracts `Authorization: Bearer <token>`, checks revocation list, verifies signature & expiry via `jsonwebtoken`, handles `TokenExpiredError` / `JsonWebTokenError` with `401 Unauthorized`, and attaches `req.user`.

3. **Secure API Endpoints** (`src/routes/studentRoutes.js`, `src/controllers/studentController.js`)
   - All `/api/students` routes (`GET /api/students`, `GET /api/students/stats`, `GET /api/students/:id`, `POST /api/students`, `PUT /api/students/:id`, `DELETE /api/students/:id`) are protected by `router.use(verifyToken)`.

---

## Project Structure

```text
week8-task1/
├── public/
│   └── index.html                                    # Interactive browser API testbench
├── postman/
│   └── JWT_Authentication_API.postman_collection.json # Postman test collection
├── src/
│   ├── config/
│   │   └── tokenBlacklist.js                         # Token revocation store for logout
│   ├── controllers/
│   │   ├── authController.js                         # Register, login, verify, profile, logout
│   │   └── studentController.js                      # Protected placement CRUD & analytics
│   ├── data/
│   │   └── store.js                                  # In-memory store & seeded records
│   ├── middleware/
│   │   ├── authMiddleware.js                         # JWT generation & Bearer verification
│   │   └── errorHandler.js                           # ApiError, 404 & global error handler
│   ├── models/
│   │   ├── Student.js                                # Student placement repository
│   │   └── User.js                                   # User repository with bcrypt hashing
│   ├── routes/
│   │   ├── authRoutes.js                             # /api/auth routes
│   │   └── studentRoutes.js                          # Protected /api/students routes
│   └── app.js                                        # Express app & route mounting
├── tests/
│   └── auth.test.js                                  # Automated integration test suite
├── .env.example
├── .gitignore
├── package.json
├── README.md
└── server.js                                         # HTTP server entry point
```

---

## Setup & Running Locally

### 1. Install Dependencies
```bash
cd week8-task1
npm install
```
*(On Windows PowerShell if script execution policy blocks `npm.ps1`, run `npm.cmd install`.)*

### 2. Configure Environment Variables
```bash
cp .env.example .env
```
Default `.env` variables:
- `PORT=5000`
- `JWT_SECRET=student_placement_tracker_jwt_secret_key_week8_task1_change_in_prod`
- `JWT_EXPIRES_IN=1h`

### 3. Start the Server
```bash
npm start
```
The API server starts at `http://localhost:5000`, with an interactive testbench UI at `http://localhost:5000/`.

### 4. Run Automated Tests
```bash
npm test
```

---

## API Reference

| Method | Endpoint | Access | Description |
|---|---|---|---|
| `GET` | `/api/health` | Public | Service health & endpoint summary |
| `POST` | `/api/auth/register` | Public | Register user & receive JWT |
| `POST` | `/api/auth/login` | Public | Authenticate user & receive JWT |
| `POST` | `/api/auth/verify` | Public | Verify a JWT passed in body `{ token }` or `Bearer` header |
| `GET` | `/api/auth/verify` | Protected | Verify active `Bearer` JWT & inspect TTL |
| `GET` | `/api/auth/profile` | Protected | Get authenticated user profile |
| `GET` | `/api/auth/me` | Protected | Alias for `/api/auth/profile` |
| `POST` | `/api/auth/logout` | Protected | Revoke active JWT |
| `GET` | `/api/students` | Protected | List/filter/paginate student placement records |
| `GET` | `/api/students/stats` | Protected | Aggregated placement metrics |
| `GET` | `/api/students/:id` | Protected | Fetch single student record |
| `POST` | `/api/students` | Protected | Create student placement record |
| `PUT` | `/api/students/:id` | Protected | Update student placement record |
| `DELETE` | `/api/students/:id` | Protected | Delete student placement record |


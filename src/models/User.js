import bcrypt from 'bcryptjs';
import crypto from 'crypto';
import { usersStore } from '../data/store.js';

const SALT_ROUNDS = 10;

export const ROLES = Object.freeze({
  STUDENT: 'student',
  RECRUITER: 'recruiter',
  ADMIN: 'admin'
});

/**
 * Strip sensitive credentials before returning a user object in API responses
 */
export const sanitizeUser = (user) => {
  if (!user) return null;
  const { password, ...safeUser } = user;
  return safeUser;
};

/**
 * User Repository / Model encapsulating password hashing and verification
 */
const User = {
  async findByEmail(email) {
    if (!email) return null;
    const normalized = String(email).trim().toLowerCase();
    return usersStore.find((u) => u.email === normalized) || null;
  },

  async findById(id) {
    if (!id) return null;
    return usersStore.find((u) => u.id === String(id)) || null;
  },

  async create({ name, email, password, role = ROLES.STUDENT, department = 'Computer Science' }) {
    const normalizedEmail = String(email).trim().toLowerCase();
    const hashedPassword = await bcrypt.hash(password, SALT_ROUNDS);
    const now = new Date().toISOString();

    const newUser = {
      id: crypto.randomUUID(),
      name: String(name).trim(),
      email: normalizedEmail,
      password: hashedPassword,
      role: Object.values(ROLES).includes(role) ? role : ROLES.STUDENT,
      department: String(department || 'Computer Science').trim(),
      createdAt: now,
      updatedAt: now
    };

    usersStore.push(newUser);
    return newUser;
  },

  async comparePassword(candidatePassword, hashedPassword) {
    if (!candidatePassword || !hashedPassword) return false;
    return bcrypt.compare(candidatePassword, hashedPassword);
  },

  async count() {
    return usersStore.length;
  }
};

export default User;


import { studentsStore, getNextStudentId } from '../data/store.js';

export const PLACEMENT_STATUSES = ['Placed', 'Interviewing', 'Pending', 'Not Interested'];

const Student = {
  findAll() {
    return [...studentsStore];
  },

  findById(id) {
    const numericId = Number(id);
    if (!Number.isInteger(numericId) || numericId <= 0) return null;
    return studentsStore.find((s) => s.id === numericId) || null;
  },

  findByRollOrEmail(rollNumber, email, excludeId = null) {
    const normRoll = rollNumber ? String(rollNumber).trim().toLowerCase() : null;
    const normEmail = email ? String(email).trim().toLowerCase() : null;

    return (
      studentsStore.find((s) => {
        if (excludeId !== null && s.id === excludeId) return false;
        const rollMatch = normRoll && s.rollNumber.toLowerCase() === normRoll;
        const emailMatch = normEmail && s.email.toLowerCase() === normEmail;
        return rollMatch || emailMatch;
      }) || null
    );
  },

  create(payload, userId = 'system') {
    const now = new Date().toISOString();
    const record = {
      id: getNextStudentId(),
      name: String(payload.name).trim(),
      rollNumber: String(payload.rollNumber).trim().toUpperCase(),
      email: String(payload.email).trim().toLowerCase(),
      department: String(payload.department).trim(),
      cgpa: Number(payload.cgpa),
      placementStatus: payload.placementStatus || 'Pending',
      company: payload.company ? String(payload.company).trim() : null,
      roleOffered: payload.roleOffered ? String(payload.roleOffered).trim() : null,
      packageOffered: payload.packageOffered !== undefined ? Number(payload.packageOffered) : 0,
      skills: Array.isArray(payload.skills)
        ? payload.skills.map((s) => String(s).trim()).filter(Boolean)
        : [],
      createdBy: userId,
      createdAt: now,
      updatedAt: now
    };

    studentsStore.push(record);
    return record;
  },

  updateById(id, updates, userId = 'system') {
    const index = studentsStore.findIndex((s) => s.id === Number(id));
    if (index === -1) return null;

    const existing = studentsStore[index];
    const updated = {
      ...existing,
      ...updates,
      id: existing.id,
      updatedBy: userId,
      updatedAt: new Date().toISOString()
    };

    studentsStore[index] = updated;
    return updated;
  },

  deleteById(id) {
    const index = studentsStore.findIndex((s) => s.id === Number(id));
    if (index === -1) return null;
    const [removed] = studentsStore.splice(index, 1);
    return removed;
  }
};

export default Student;


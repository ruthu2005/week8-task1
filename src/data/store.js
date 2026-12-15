/**
 * Centralized In-Memory Store
 * Provides zero-config persistence for Users and Student Placement records
 * with clean reset helpers for deterministic automated testing.
 */

const INITIAL_STUDENTS = [
  {
    id: 1,
    name: 'Aarav Sharma',
    rollNumber: 'CS2026-001',
    email: 'aarav.sharma@college.edu',
    department: 'Computer Science',
    cgpa: 8.95,
    placementStatus: 'Placed',
    company: 'TechCorp Solutions',
    roleOffered: 'Software Development Engineer',
    packageOffered: 14.5,
    skills: ['Node.js', 'Express', 'React', 'MongoDB'],
    createdBy: 'system',
    createdAt: '2026-09-01T10:00:00.000Z',
    updatedAt: '2026-09-01T10:00:00.000Z'
  },
  {
    id: 2,
    name: 'Priya Nair',
    rollNumber: 'IT2026-014',
    email: 'priya.nair@college.edu',
    department: 'Information Technology',
    cgpa: 9.2,
    placementStatus: 'Placed',
    company: 'CloudScale Systems',
    roleOffered: 'Backend Engineer',
    packageOffered: 16.0,
    skills: ['Node.js', 'PostgreSQL', 'Docker', 'JWT'],
    createdBy: 'system',
    createdAt: '2026-09-02T11:30:00.000Z',
    updatedAt: '2026-09-02T11:30:00.000Z'
  },
  {
    id: 3,
    name: 'Rohan Verma',
    rollNumber: 'CS2026-022',
    email: 'rohan.verma@college.edu',
    department: 'Computer Science',
    cgpa: 7.85,
    placementStatus: 'Interviewing',
    company: 'FinEdge Analytics',
    roleOffered: 'Associate Full Stack Developer',
    packageOffered: 0,
    skills: ['JavaScript', 'React', 'REST APIs'],
    createdBy: 'system',
    createdAt: '2026-09-03T09:15:00.000Z',
    updatedAt: '2026-09-03T09:15:00.000Z'
  },
  {
    id: 4,
    name: 'Sneha Kulkarni',
    rollNumber: 'EC2026-008',
    email: 'sneha.kulkarni@college.edu',
    department: 'Electronics',
    cgpa: 8.4,
    placementStatus: 'Pending',
    company: null,
    roleOffered: null,
    packageOffered: 0,
    skills: ['Python', 'C++', 'Embedded Systems'],
    createdBy: 'system',
    createdAt: '2026-09-04T14:20:00.000Z',
    updatedAt: '2026-09-04T14:20:00.000Z'
  },
  {
    id: 5,
    name: 'Vikram Patel',
    rollNumber: 'CS2026-035',
    email: 'vikram.patel@college.edu',
    department: 'Computer Science',
    cgpa: 9.45,
    placementStatus: 'Placed',
    company: 'NextGen AI Labs',
    roleOffered: 'Platform Engineer',
    packageOffered: 21.0,
    skills: ['TypeScript', 'Node.js', 'Kubernetes', 'GraphQL'],
    createdBy: 'system',
    createdAt: '2026-09-05T16:45:00.000Z',
    updatedAt: '2026-09-05T16:45:00.000Z'
  }
];

export const usersStore = [];
export const studentsStore = INITIAL_STUDENTS.map((s) => ({ ...s, skills: [...s.skills] }));

let nextStudentId = INITIAL_STUDENTS.length + 1;

export const getNextStudentId = () => nextStudentId++;

export const resetStore = () => {
  usersStore.length = 0;
  studentsStore.length = 0;
  INITIAL_STUDENTS.forEach((s) => {
    studentsStore.push({ ...s, skills: [...s.skills] });
  });
  nextStudentId = INITIAL_STUDENTS.length + 1;
};


import Student, { PLACEMENT_STATUSES } from '../models/Student.js';
import { ApiError } from '../middleware/errorHandler.js';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * GET /api/students (Protected)
 * Retrieve all student placement records with filtering, sorting, and pagination.
 */
export const getAllStudents = (req, res, next) => {
  try {
    let list = Student.findAll();
    const {
      department,
      status,
      company,
      minCgpa,
      maxCgpa,
      search,
      sortBy,
      order,
      page,
      limit
    } = req.query;

    if (department) {
      const target = department.trim().toLowerCase();
      list = list.filter((s) => s.department?.toLowerCase() === target);
    }

    if (status) {
      const target = status.trim().toLowerCase();
      list = list.filter((s) => s.placementStatus?.toLowerCase() === target);
    }

    if (company) {
      const target = company.trim().toLowerCase();
      list = list.filter((s) => s.company?.toLowerCase().includes(target));
    }

    if (minCgpa !== undefined) {
      const min = parseFloat(minCgpa);
      if (Number.isNaN(min)) {
        throw ApiError.badRequest("Query parameter 'minCgpa' must be a valid number.");
      }
      list = list.filter((s) => s.cgpa >= min);
    }

    if (maxCgpa !== undefined) {
      const max = parseFloat(maxCgpa);
      if (Number.isNaN(max)) {
        throw ApiError.badRequest("Query parameter 'maxCgpa' must be a valid number.");
      }
      list = list.filter((s) => s.cgpa <= max);
    }

    if (search) {
      const term = search.trim().toLowerCase();
      list = list.filter((s) => {
        const nameMatch = s.name.toLowerCase().includes(term);
        const rollMatch = s.rollNumber.toLowerCase().includes(term);
        const skillsMatch =
          Array.isArray(s.skills) &&
          s.skills.some((skill) => skill.toLowerCase().includes(term));
        return nameMatch || rollMatch || skillsMatch;
      });
    }

    const sortField = sortBy || 'id';
    const sortOrder = order && order.toLowerCase() === 'desc' ? -1 : 1;

    list.sort((a, b) => {
      const valA = a[sortField];
      const valB = b[sortField];
      if (valA === undefined || valA === null) return 1;
      if (valB === undefined || valB === null) return -1;
      if (typeof valA === 'string') return valA.localeCompare(valB) * sortOrder;
      return (valA - valB) * sortOrder;
    });

    const pageNum = page !== undefined ? parseInt(page, 10) : 1;
    const limitNum = limit !== undefined ? parseInt(limit, 10) : 10;

    if (Number.isNaN(pageNum) || pageNum < 1) {
      throw ApiError.badRequest('Page parameter must be a positive integer >= 1.');
    }
    if (Number.isNaN(limitNum) || limitNum < 1 || limitNum > 100) {
      throw ApiError.badRequest('Limit parameter must be between 1 and 100.');
    }

    const totalItems = list.length;
    const totalPages = Math.ceil(totalItems / limitNum) || 1;
    const startIndex = (pageNum - 1) * limitNum;
    const paginatedResults = list.slice(startIndex, startIndex + limitNum);

    return res.status(200).json({
      success: true,
      message: 'Student placement records retrieved successfully.',
      requestedBy: req.user.email,
      count: paginatedResults.length,
      pagination: {
        totalItems,
        totalPages,
        currentPage: pageNum,
        limit: limitNum,
        hasNextPage: pageNum < totalPages,
        hasPrevPage: pageNum > 1
      },
      data: paginatedResults
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * GET /api/students/stats (Protected)
 * Retrieve aggregated placement analytics.
 */
export const getPlacementStats = (req, res, next) => {
  try {
    const students = Student.findAll();
    const totalStudents = students.length;
    const placedStudents = students.filter((s) => s.placementStatus === 'Placed');
    const interviewingCount = students.filter((s) => s.placementStatus === 'Interviewing').length;
    const pendingCount = students.filter((s) => s.placementStatus === 'Pending').length;

    const packages = placedStudents
      .map((s) => Number(s.packageOffered || 0))
      .filter((pkg) => pkg > 0);

    const avgPackage = packages.length
      ? Number((packages.reduce((sum, val) => sum + val, 0) / packages.length).toFixed(2))
      : 0;
    const highestPackage = packages.length ? Math.max(...packages) : 0;

    const departmentBreakdown = students.reduce((acc, student) => {
      const dept = student.department || 'Unspecified';
      if (!acc[dept]) {
        acc[dept] = { total: 0, placed: 0 };
      }
      acc[dept].total += 1;
      if (student.placementStatus === 'Placed') {
        acc[dept].placed += 1;
      }
      return acc;
    }, {});

    return res.status(200).json({
      success: true,
      message: 'Placement statistics retrieved successfully.',
      requestedBy: req.user.email,
      data: {
        totalStudents,
        placedCount: placedStudents.length,
        interviewingCount,
        pendingCount,
        placementRate: totalStudents
          ? Number(((placedStudents.length / totalStudents) * 100).toFixed(1))
          : 0,
        averagePackageLPA: avgPackage,
        highestPackageLPA: highestPackage,
        departmentBreakdown
      }
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * GET /api/students/:id (Protected)
 */
export const getStudentById = (req, res, next) => {
  try {
    const student = Student.findById(req.params.id);
    if (!student) {
      throw ApiError.notFound(`Student record with ID ${req.params.id} was not found.`);
    }

    return res.status(200).json({
      success: true,
      message: 'Student record retrieved successfully.',
      data: student
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * POST /api/students (Protected)
 */
export const createStudent = (req, res, next) => {
  try {
    const {
      name,
      rollNumber,
      email,
      department,
      cgpa,
      placementStatus,
      company,
      roleOffered,
      packageOffered,
      skills
    } = req.body || {};

    if (!name || !rollNumber || !email || !department || cgpa === undefined) {
      throw ApiError.badRequest(
        'Fields name, rollNumber, email, department, and cgpa are required.'
      );
    }

    if (!EMAIL_REGEX.test(String(email).trim())) {
      throw ApiError.badRequest('Please provide a valid student email address.');
    }

    const numericCgpa = Number(cgpa);
    if (Number.isNaN(numericCgpa) || numericCgpa < 0 || numericCgpa > 10) {
      throw ApiError.badRequest('CGPA must be a number between 0 and 10.');
    }

    if (placementStatus && !PLACEMENT_STATUSES.includes(placementStatus)) {
      throw ApiError.badRequest(
        `Invalid placementStatus. Allowed values: ${PLACEMENT_STATUSES.join(', ')}.`
      );
    }

    const duplicate = Student.findByRollOrEmail(rollNumber, email);
    if (duplicate) {
      throw ApiError.conflict('A student with this rollNumber or email already exists.');
    }

    const created = Student.create(
      {
        name,
        rollNumber,
        email,
        department,
        cgpa: numericCgpa,
        placementStatus,
        company,
        roleOffered,
        packageOffered,
        skills
      },
      req.user.id
    );

    return res.status(201).json({
      success: true,
      message: 'Student placement record created successfully.',
      data: created
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * PUT /api/students/:id (Protected)
 */
export const updateStudent = (req, res, next) => {
  try {
    const existing = Student.findById(req.params.id);
    if (!existing) {
      throw ApiError.notFound(`Student record with ID ${req.params.id} was not found.`);
    }

    const {
      name,
      rollNumber,
      email,
      department,
      cgpa,
      placementStatus,
      company,
      roleOffered,
      packageOffered,
      skills
    } = req.body || {};

    if (email !== undefined && !EMAIL_REGEX.test(String(email).trim())) {
      throw ApiError.badRequest('Please provide a valid email address.');
    }

    if (cgpa !== undefined) {
      const numericCgpa = Number(cgpa);
      if (Number.isNaN(numericCgpa) || numericCgpa < 0 || numericCgpa > 10) {
        throw ApiError.badRequest('CGPA must be a number between 0 and 10.');
      }
    }

    if (placementStatus !== undefined && !PLACEMENT_STATUSES.includes(placementStatus)) {
      throw ApiError.badRequest(
        `Invalid placementStatus. Allowed values: ${PLACEMENT_STATUSES.join(', ')}.`
      );
    }

    if (rollNumber || email) {
      const duplicate = Student.findByRollOrEmail(rollNumber, email, existing.id);
      if (duplicate) {
        throw ApiError.conflict('Another student already uses this rollNumber or email.');
      }
    }

    const updates = {};
    if (name !== undefined) updates.name = String(name).trim();
    if (rollNumber !== undefined) updates.rollNumber = String(rollNumber).trim().toUpperCase();
    if (email !== undefined) updates.email = String(email).trim().toLowerCase();
    if (department !== undefined) updates.department = String(department).trim();
    if (cgpa !== undefined) updates.cgpa = Number(cgpa);
    if (placementStatus !== undefined) updates.placementStatus = placementStatus;
    if (company !== undefined) updates.company = company ? String(company).trim() : null;
    if (roleOffered !== undefined) updates.roleOffered = roleOffered ? String(roleOffered).trim() : null;
    if (packageOffered !== undefined) updates.packageOffered = Number(packageOffered);
    if (skills !== undefined) {
      updates.skills = Array.isArray(skills)
        ? skills.map((s) => String(s).trim()).filter(Boolean)
        : existing.skills;
    }

    const updated = Student.updateById(existing.id, updates, req.user.id);

    return res.status(200).json({
      success: true,
      message: 'Student placement record updated successfully.',
      data: updated
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * DELETE /api/students/:id (Protected)
 */
export const deleteStudent = (req, res, next) => {
  try {
    const deleted = Student.deleteById(req.params.id);
    if (!deleted) {
      throw ApiError.notFound(`Student record with ID ${req.params.id} was not found.`);
    }

    return res.status(200).json({
      success: true,
      message: 'Student placement record deleted successfully.',
      data: deleted
    });
  } catch (error) {
    return next(error);
  }
};


import { Router } from 'express';
import { asyncHandler } from '../utils/asyncHandler.js';
import { validate } from '../middleware/validate.middleware.js';
import { requireAuth, requireRole } from '../middleware/auth.middleware.js';
import {
  createEmployeeValidator,
  updateEmployeeValidator,
  employeeIdParamValidator,
} from '../validators/employee.validator.js';
import {
  createEmployeeController,
  getEmployeeController,
  listEmployeesController,
  updateEmployeeController,
} from '../controllers/employee.controller.js';

const router = Router();

// Listing and detail require at least admin or manager
router.use(requireAuth);

router.get('/', requireRole('admin', 'manager'), asyncHandler(listEmployeesController));
router.get(
  '/:id',
  requireRole('admin', 'manager'),
  employeeIdParamValidator,
  validate,
  asyncHandler(getEmployeeController),
);

// Create and update are admin-only
router.post(
  '/',
  requireRole('admin'),
  createEmployeeValidator,
  validate,
  asyncHandler(createEmployeeController),
);
router.put(
  '/:id',
  requireRole('admin'),
  employeeIdParamValidator,
  updateEmployeeValidator,
  validate,
  asyncHandler(updateEmployeeController),
);

export default router;

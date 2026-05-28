import { Router } from 'express';
import { asyncHandler } from '../utils/asyncHandler.js';
import { validate } from '../middleware/validate.middleware.js';
import { requireAuth, requireRole } from '../middleware/auth.middleware.js';
import {
  createDepartmentValidator,
  departmentIdParamValidator,
  updateDepartmentValidator,
} from '../validators/department.validator.js';
import {
  createDepartmentController,
  getDepartmentController,
  listDepartmentsController,
  updateDepartmentController,
} from '../controllers/department.controller.js';

const router = Router();

router.use(requireAuth);

router.get('/', asyncHandler(listDepartmentsController));
router.get('/:id', departmentIdParamValidator, validate, asyncHandler(getDepartmentController));

router.post(
  '/',
  requireRole('admin'),
  createDepartmentValidator,
  validate,
  asyncHandler(createDepartmentController),
);

router.put(
  '/:id',
  requireRole('admin'),
  departmentIdParamValidator,
  updateDepartmentValidator,
  validate,
  asyncHandler(updateDepartmentController),
);

export default router;


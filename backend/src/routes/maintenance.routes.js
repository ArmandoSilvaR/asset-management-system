import { Router } from 'express';
import { asyncHandler } from '../utils/asyncHandler.js';
import { validate } from '../middleware/validate.middleware.js';
import { requireAuth, requireRole } from '../middleware/auth.middleware.js';
import {
  maintenanceIdParamValidator,
  createMaintenanceValidator,
  updateMaintenanceValidator,
} from '../validators/maintenance.validator.js';
import {
  listMaintenancesController,
  getMaintenanceController,
  createMaintenanceController,
  updateMaintenanceController,
  deleteMaintenanceController,
} from '../controllers/maintenance.controller.js';

const router = Router();

// All maintenance routes require authentication
router.use(requireAuth);

// Anyone logged in can list or get a maintenance record
router.get('/', asyncHandler(listMaintenancesController));
router.get(
  '/:id',
  maintenanceIdParamValidator,
  validate,
  asyncHandler(getMaintenanceController),
);

// Admin and managers can schedule/create new maintenance tasks
router.post(
  '/',
  requireRole('admin', 'manager'),
  createMaintenanceValidator,
  validate,
  asyncHandler(createMaintenanceController),
);

// Admin, manager, and technicians can update maintenance records (e.g. status)
router.put(
  '/:id',
  requireRole('admin', 'manager', 'tech'),
  maintenanceIdParamValidator,
  updateMaintenanceValidator,
  validate,
  asyncHandler(updateMaintenanceController),
);

// Admin and managers can delete maintenance records
router.delete(
  '/:id',
  requireRole('admin', 'manager'),
  maintenanceIdParamValidator,
  validate,
  asyncHandler(deleteMaintenanceController),
);

export default router;

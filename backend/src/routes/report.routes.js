import { Router } from 'express';
import { asyncHandler } from '../utils/asyncHandler.js';
import { requireAuth, requireRole } from '../middleware/auth.middleware.js';
import {
  getAssetsReportController,
  getMaintenancesReportController,
  getDepreciationReportController,
} from '../controllers/report.controller.js';

const router = Router();

// All reporting routes require auth and roles: admin or manager
router.use(requireAuth);
router.use(requireRole('admin', 'manager'));

router.get('/assets', asyncHandler(getAssetsReportController));
router.get('/maintenances', asyncHandler(getMaintenancesReportController));
router.get('/depreciation', asyncHandler(getDepreciationReportController));

export default router;

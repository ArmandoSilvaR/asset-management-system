import { Router } from 'express';
import { asyncHandler } from '../utils/asyncHandler.js';
import { requireAuth, requireRole } from '../middleware/auth.middleware.js';
import { listLogsController } from '../controllers/log.controller.js';

const router = Router();

// Log routes require authentication and admin role
router.use(requireAuth);
router.use(requireRole('admin'));

router.get('/', asyncHandler(listLogsController));

export default router;

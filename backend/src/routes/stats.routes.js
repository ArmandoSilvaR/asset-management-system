import { Router } from 'express';
import { requireAuth } from '../middleware/auth.middleware.js';
import { getStatsController } from '../controllers/stats.controller.js';

const router = Router();

// Endpoint for authenticated users to get stats
router.get('/', requireAuth, getStatsController);

export default router;

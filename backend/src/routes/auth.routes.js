import { Router } from 'express';
import { asyncHandler } from '../utils/asyncHandler.js';
import { validate } from '../middleware/validate.middleware.js';
import { loginValidator } from '../validators/auth.validator.js';
import { loginController, meController } from '../controllers/auth.controller.js';
import { requireAuth } from '../middleware/auth.middleware.js';

const router = Router();

router.post('/login', loginValidator, validate, asyncHandler(loginController));
router.get('/me', requireAuth, asyncHandler(meController));

export default router;


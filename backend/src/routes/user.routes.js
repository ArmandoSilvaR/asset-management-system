import { Router } from 'express';
import { asyncHandler } from '../utils/asyncHandler.js';
import { validate } from '../middleware/validate.middleware.js';
import { requireAuth, requireRole } from '../middleware/auth.middleware.js';
import {
  createUserValidator,
  updateUserValidator,
  userIdParamValidator,
} from '../validators/user.validator.js';
import {
  createUserController,
  getUserController,
  listUsersController,
  updateUserController,
} from '../controllers/user.controller.js';

const router = Router();

router.use(requireAuth, requireRole('admin'));

router.get('/', asyncHandler(listUsersController));
router.get('/:id', userIdParamValidator, validate, asyncHandler(getUserController));
router.post('/', createUserValidator, validate, asyncHandler(createUserController));
router.put('/:id', userIdParamValidator, updateUserValidator, validate, asyncHandler(updateUserController));

export default router;


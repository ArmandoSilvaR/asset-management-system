import { Router } from 'express';
import { asyncHandler } from '../utils/asyncHandler.js';
import { validate } from '../middleware/validate.middleware.js';
import { requireAuth } from '../middleware/auth.middleware.js';
import { notificationIdParamValidator } from '../validators/notification.validator.js';
import {
  listNotificationsController,
  readNotificationController,
  readAllNotificationsController,
  deleteNotificationController,
} from '../controllers/notification.controller.js';

const router = Router();

// All notification routes require authentication
router.use(requireAuth);

router.get('/', asyncHandler(listNotificationsController));

router.put('/read-all', asyncHandler(readAllNotificationsController));

router.put(
  '/:id/read',
  notificationIdParamValidator,
  validate,
  asyncHandler(readNotificationController),
);

router.delete(
  '/:id',
  notificationIdParamValidator,
  validate,
  asyncHandler(deleteNotificationController),
);

export default router;

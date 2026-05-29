import { Router } from 'express';
import { asyncHandler } from '../utils/asyncHandler.js';
import { validate } from '../middleware/validate.middleware.js';
import { requireAuth, requireRole } from '../middleware/auth.middleware.js';
import {
  assetIdParamValidator,
  createAssetValidator,
  updateAssetValidator,
  assignAssetValidator,
} from '../validators/asset.validator.js';
import {
  createAssetController,
  deleteAssetController,
  getAssetController,
  listAssetsController,
  updateAssetController,
  assignAssetController,
  getAssetHistoryController,
} from '../controllers/asset.controller.js';

const router = Router();

router.get('/', asyncHandler(listAssetsController));

router.get(
  '/:id',
  assetIdParamValidator,
  validate,
  asyncHandler(getAssetController),
);

router.get(
  '/:id/history',
  requireAuth,
  requireRole('admin', 'manager'),
  assetIdParamValidator,
  validate,
  asyncHandler(getAssetHistoryController),
);

router.post(
  '/',
  requireAuth,
  requireRole('admin', 'manager'),
  createAssetValidator,
  validate,
  asyncHandler(createAssetController),
);

router.put(
  '/:id',
  requireAuth,
  requireRole('admin', 'manager'),
  assetIdParamValidator,
  updateAssetValidator,
  validate,
  asyncHandler(updateAssetController),
);

router.delete(
  '/:id',
  requireAuth,
  requireRole('admin', 'manager'),
  assetIdParamValidator,
  validate,
  asyncHandler(deleteAssetController),
);

router.post(
  '/:id/assign',
  requireAuth,
  requireRole('admin'),
  assetIdParamValidator,
  assignAssetValidator,
  validate,
  asyncHandler(assignAssetController),
);

export default router;


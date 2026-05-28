import { Router } from 'express';
import { asyncHandler } from '../utils/asyncHandler.js';
import { validate } from '../middleware/validate.middleware.js';
import { requireAuth, requireRole } from '../middleware/auth.middleware.js';
import {
  assetIdParamValidator,
  createAssetValidator,
  updateAssetValidator,
} from '../validators/asset.validator.js';
import {
  createAssetController,
  deleteAssetController,
  getAssetController,
  listAssetsController,
  updateAssetController,
} from '../controllers/asset.controller.js';

const router = Router();

router.get('/', asyncHandler(listAssetsController));

router.get(
  '/:id',
  assetIdParamValidator,
  validate,
  asyncHandler(getAssetController),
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

export default router;


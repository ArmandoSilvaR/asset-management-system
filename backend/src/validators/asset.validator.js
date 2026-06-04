import { body, param } from 'express-validator';

export const assetIdParamValidator = [
  param('id').isString().trim().notEmpty(),
];

export const createAssetValidator = [
  body('name').isString().trim().notEmpty(),
  body('category').isString().trim().notEmpty(),
  body('serialNumber').isString().trim().notEmpty(),
  body('status').isIn(['available', 'assigned', 'maintenance', 'retired']),
  body('assignedTo').optional({ nullable: true }).isString().trim(),
  body('purchaseDate').isISO8601(),
  body('cost').isFloat({ min: 0 }),
  body('warranty').optional({ nullable: true }).isObject(),
  body('warranty.provider').optional({ nullable: true }).isString().trim(),
  body('warranty.expiresAt').optional({ nullable: true }).isISO8601(),
  body('warranty.months').optional({ nullable: true }).isInt({ min: 0 }),
  body('location').isObject(),
  body('location.site').isString().trim().notEmpty(),
  body('location.area').optional({ nullable: true }).isString().trim(),
  body('location.room').optional({ nullable: true }).isString().trim(),
  body('assignedToEmployeeId').optional({ nullable: true }).isString().trim(),
  body('assignedToDeptId').optional({ nullable: true }).isString().trim(),
  body('depreciation').optional({ nullable: true }).isObject(),
  body('depreciation.method').optional().isIn(['straight_line']),
  body('depreciation.usefulLifeMonths').optional({ nullable: true }).isInt({ min: 1 }),
  body('depreciation.salvageValue').optional({ nullable: true }).isFloat({ min: 0 }),
];

export const updateAssetValidator = [
  body('name').optional().isString().trim().notEmpty(),
  body('category').optional().isString().trim().notEmpty(),
  body('serialNumber').optional().isString().trim().notEmpty(),
  body('status').optional().isIn(['available', 'assigned', 'maintenance', 'retired']),
  body('assignedTo').optional({ nullable: true }).isString().trim(),
  body('purchaseDate').optional().isISO8601(),
  body('cost').optional().isFloat({ min: 0 }),
  body('warranty').optional({ nullable: true }).isObject(),
  body('warranty.provider').optional({ nullable: true }).isString().trim(),
  body('warranty.expiresAt').optional({ nullable: true }).isISO8601(),
  body('warranty.months').optional({ nullable: true }).isInt({ min: 0 }),
  body('location').optional().isObject(),
  body('location.site').optional().isString().trim().notEmpty(),
  body('location.area').optional({ nullable: true }).isString().trim(),
  body('location.room').optional({ nullable: true }).isString().trim(),
  body('assignedToEmployeeId').optional({ nullable: true }).isString().trim(),
  body('assignedToDeptId').optional({ nullable: true }).isString().trim(),
  body('depreciation').optional({ nullable: true }).isObject(),
  body('depreciation.method').optional().isIn(['straight_line']),
  body('depreciation.usefulLifeMonths').optional({ nullable: true }).isInt({ min: 1 }),
  body('depreciation.salvageValue').optional({ nullable: true }).isFloat({ min: 0 }),
];

export const assignAssetValidator = [
  body('employeeId').optional({ nullable: true }).isString().trim(),
  body('deptId').optional({ nullable: true }).isString().trim(),
  body('notes').optional({ nullable: true }).isString().trim(),
];


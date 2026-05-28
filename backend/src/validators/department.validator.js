import { body, param } from 'express-validator';

export const departmentIdParamValidator = [
  param('id').isString().trim().notEmpty(),
];

export const createDepartmentValidator = [
  body('name').isString().trim().notEmpty(),
  body('code').optional({ nullable: true }).isString().trim().notEmpty(),
  body('description').optional({ nullable: true }).isString().trim(),
  body('isActive').optional().isBoolean(),
];

export const updateDepartmentValidator = [
  body('name').optional().isString().trim().notEmpty(),
  body('code').optional({ nullable: true }).isString().trim().notEmpty(),
  body('description').optional({ nullable: true }).isString().trim(),
  body('isActive').optional().isBoolean(),
];


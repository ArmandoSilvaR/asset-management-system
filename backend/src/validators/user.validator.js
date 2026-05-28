import { body, param } from 'express-validator';

export const userIdParamValidator = [param('id').isString().trim().notEmpty()];

export const createUserValidator = [
  body('email').isEmail().normalizeEmail().notEmpty(),
  body('password').isString().isLength({ min: 6 }),
  body('role').isIn(['admin', 'manager', 'tech', 'user']),
  body('isActive').optional().isBoolean(),
];

export const updateUserValidator = [
  body('email').optional().isEmail().normalizeEmail().notEmpty(),
  body('password').optional().isString().isLength({ min: 6 }),
  body('role').optional().isIn(['admin', 'manager', 'tech', 'user']),
  body('isActive').optional().isBoolean(),
];


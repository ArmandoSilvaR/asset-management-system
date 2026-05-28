import { body, param } from 'express-validator';

export const employeeIdParamValidator = [param('id').isString().trim().notEmpty()];

export const createEmployeeValidator = [
  body('firstName').isString().trim().notEmpty().withMessage('El nombre es requerido'),
  body('lastName').isString().trim().notEmpty().withMessage('El apellido es requerido'),
  body('employeeCode').optional({ nullable: true }).isString().trim(),
  body('jobTitle').optional({ nullable: true }).isString().trim(),
  body('departmentId').optional({ nullable: true }).isString().trim(),
  body('userId').optional({ nullable: true }).isString().trim(),
  body('phone').optional({ nullable: true }).isString().trim(),
  body('isActive').optional().isBoolean(),
];

export const updateEmployeeValidator = [
  body('firstName').optional().isString().trim().notEmpty(),
  body('lastName').optional().isString().trim().notEmpty(),
  body('employeeCode').optional({ nullable: true }).isString().trim(),
  body('jobTitle').optional({ nullable: true }).isString().trim(),
  body('departmentId').optional({ nullable: true }).isString().trim(),
  body('userId').optional({ nullable: true }).isString().trim(),
  body('phone').optional({ nullable: true }).isString().trim(),
  body('isActive').optional().isBoolean(),
];

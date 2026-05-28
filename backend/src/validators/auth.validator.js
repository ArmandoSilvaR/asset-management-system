import { body } from 'express-validator';

export const loginValidator = [
  body('email').isEmail().normalizeEmail().notEmpty(),
  body('password').isString().notEmpty(),
];


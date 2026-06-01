import { param } from 'express-validator';

export const notificationIdParamValidator = [
  param('id').isString().trim().notEmpty(),
];

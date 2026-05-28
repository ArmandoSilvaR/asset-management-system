import { validationResult } from 'express-validator';

export function validate(req, _res, next) {
  const result = validationResult(req);
  if (result.isEmpty()) return next();

  const err = new Error('Validation failed');
  err.statusCode = 422;
  err.details = result.array({ onlyFirstError: true });
  return next(err);
}


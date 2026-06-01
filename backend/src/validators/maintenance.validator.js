import { body, param } from 'express-validator';

export const maintenanceIdParamValidator = [
  param('id').isString().trim().notEmpty(),
];

export const createMaintenanceValidator = [
  body('assetId').isString().trim().notEmpty().withMessage('El ID del activo es requerido'),
  body('title').isString().trim().notEmpty().withMessage('El título es requerido'),
  body('type').isIn(['preventive', 'corrective', 'predictive', 'upgrade', 'other']).withMessage('Tipo de mantenimiento inválido'),
  body('scheduledDate').isISO8601().withMessage('La fecha programada debe ser una fecha ISO8601 válida'),
  body('description').optional({ nullable: true }).isString().trim(),
  body('cost').optional({ nullable: true }).isFloat({ min: 0 }).withMessage('El costo debe ser un número mayor o igual a 0'),
  body('technician').optional({ nullable: true }).isString().trim(),
];

export const updateMaintenanceValidator = [
  body('assetId').optional().isString().trim().notEmpty().withMessage('El ID del activo no puede estar vacío'),
  body('title').optional().isString().trim().notEmpty().withMessage('El título no puede estar vacío'),
  body('type').optional().isIn(['preventive', 'corrective', 'predictive', 'upgrade', 'other']).withMessage('Tipo de mantenimiento inválido'),
  body('scheduledDate').optional().isISO8601().withMessage('La fecha programada debe ser una fecha ISO8601 válida'),
  body('completedDate').optional({ nullable: true }).isISO8601().withMessage('La fecha de finalización debe ser una fecha ISO8601 válida'),
  body('status').optional().isIn(['scheduled', 'in_progress', 'completed', 'cancelled']).withMessage('Estado de mantenimiento inválido'),
  body('description').optional({ nullable: true }).isString().trim(),
  body('cost').optional({ nullable: true }).isFloat({ min: 0 }).withMessage('El costo debe ser un número mayor o igual a 0'),
  body('technician').optional({ nullable: true }).isString().trim(),
  body('postMaintenanceStatus').optional().isIn(['available', 'retired']).withMessage('El estado del activo posterior debe ser available o retired'),
];

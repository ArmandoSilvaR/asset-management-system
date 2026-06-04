import { body, param } from 'express-validator';

export const ticketIdParamValidator = [
  param('id').isString().trim().notEmpty(),
];

export const createTicketValidator = [
  body('assetId').isString().trim().notEmpty().withMessage('El activo es requerido'),
  body('title').isString().trim().notEmpty().withMessage('El titulo es requerido'),
  body('description').isString().trim().notEmpty().withMessage('La descripcion es requerida'),
  body('priority').optional().isIn(['low', 'medium', 'high', 'critical']),
];

export const updateTicketValidator = [
  body('status').optional().isIn(['open', 'in_progress', 'resolved', 'closed']),
  body('priority').optional().isIn(['low', 'medium', 'high', 'critical']),
  body('assignedToUserId').optional({ nullable: true }).isString().trim(),
  body('resolutionNotes').optional({ nullable: true }).isString().trim(),
];

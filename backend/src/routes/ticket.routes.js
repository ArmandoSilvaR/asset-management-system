import { Router } from 'express';
import { asyncHandler } from '../utils/asyncHandler.js';
import { requireAuth } from '../middleware/auth.middleware.js';
import { validate } from '../middleware/validate.middleware.js';
import {
  createTicketValidator,
  ticketIdParamValidator,
  updateTicketValidator,
} from '../validators/ticket.validator.js';
import {
  createTicketController,
  getTicketController,
  listTicketsController,
  updateTicketController,
} from '../controllers/ticket.controller.js';

const router = Router();

router.use(requireAuth);

router.get('/', asyncHandler(listTicketsController));
router.get('/:id', ticketIdParamValidator, validate, asyncHandler(getTicketController));
router.post('/', createTicketValidator, validate, asyncHandler(createTicketController));
router.put(
  '/:id',
  ticketIdParamValidator,
  updateTicketValidator,
  validate,
  asyncHandler(updateTicketController),
);

export default router;

import * as ticketService from '../services/ticket.service.js';

export async function listTicketsController(req, res) {
  const tickets = ticketService.listTickets(req.user);
  res.json({ data: tickets });
}

export async function getTicketController(req, res) {
  const ticket = ticketService.getTicketById(req.params.id, req.user);
  if (!ticket) {
    const err = new Error('Ticket not found');
    err.statusCode = 404;
    throw err;
  }
  res.json({ data: ticket });
}

export async function createTicketController(req, res) {
  const ticket = await ticketService.createTicket(req.body, req.user);
  res.status(201).json({ data: ticket });
}

export async function updateTicketController(req, res) {
  const ticket = await ticketService.updateTicket(req.params.id, req.body, req.user);
  if (!ticket) {
    const err = new Error('Ticket not found');
    err.statusCode = 404;
    throw err;
  }
  res.json({ data: ticket });
}

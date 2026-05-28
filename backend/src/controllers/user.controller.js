import * as userService from '../services/user.service.js';
import { createLog } from '../services/log.service.js';

export async function listUsersController(_req, res) {
  const users = userService.listUsers();
  res.json({ data: users });
}

export async function getUserController(req, res) {
  const user = userService.getUserById(req.params.id);
  if (!user) {
    const err = new Error('User not found');
    err.statusCode = 404;
    throw err;
  }
  res.json({ data: user });
}

export async function createUserController(req, res) {
  const user = await userService.createUser(req.body);

  await createLog({
    actorUserId: req.user.id,
    action: 'user.created',
    metadata: { targetUserId: user.id, email: user.email, role: user.role, isActive: user.isActive },
  });

  res.status(201).json({ data: user });
}

export async function updateUserController(req, res) {
  const before = userService._getUserPrivateById(req.params.id);
  const user = await userService.updateUser(req.params.id, req.body);
  if (!user) {
    const err = new Error('User not found');
    err.statusCode = 404;
    throw err;
  }

  await createLog({
    actorUserId: req.user.id,
    action: 'user.updated',
    metadata: {
      targetUserId: user.id,
      changed: {
        email: before?.email !== user.email ? { from: before?.email ?? null, to: user.email } : undefined,
        role: before?.role !== user.role ? { from: before?.role ?? null, to: user.role } : undefined,
        isActive:
          (before?.isActive ?? true) !== user.isActive
            ? { from: before?.isActive ?? true, to: user.isActive }
            : undefined,
        password: req.body.password ? { reset: true } : undefined,
      },
    },
  });

  res.json({ data: user });
}


import { db } from '../database/db.js';
import { verifyPassword } from '../utils/password.js';
import { signToken } from '../utils/jwt.js';
import { createLog } from './log.service.js';

function normalizeEmail(email) {
  return String(email ?? '').trim().toLowerCase();
}

export async function login({ email, password, ip = null, userAgent = null }) {
  const emailNorm = normalizeEmail(email);

  const user = (db.data.users ?? []).find((u) => normalizeEmail(u.email) === emailNorm) ?? null;

  const invalid = async () => {
    await createLog({
      actorUserId: null,
      action: 'auth.login.failed',
      metadata: { email: emailNorm, ip, userAgent },
    });

    const err = new Error('Invalid credentials');
    err.statusCode = 401;
    throw err;
  };

  if (!user || user.isActive === false) {
    return invalid();
  }

  const ok = await verifyPassword(String(password ?? ''), String(user.passwordHash ?? ''));
  if (!ok) {
    return invalid();
  }

  const token = signToken({ sub: user.id, role: user.role });

  await createLog({
    actorUserId: user.id,
    action: 'auth.login.success',
    metadata: { email: emailNorm, ip, userAgent },
  });

  user.lastLoginAt = new Date().toISOString();
  await db.write();

  return {
    token,
    user: { id: user.id, email: user.email, role: user.role },
  };
}

export async function me(userId) {
  const user = (db.data.users ?? []).find((u) => u.id === userId) ?? null;
  if (!user) {
    const err = new Error('Unauthorized');
    err.statusCode = 401;
    throw err;
  }

  return { id: user.id, email: user.email, role: user.role };
}


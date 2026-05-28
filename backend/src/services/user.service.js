import crypto from 'node:crypto';
import { db } from '../database/db.js';
import { hashPassword } from '../utils/password.js';

function nowIso() {
  return new Date().toISOString();
}

function normalizeEmail(email) {
  return String(email ?? '').trim().toLowerCase();
}

function toPublicUser(user) {
  return {
    id: user.id,
    email: user.email,
    role: user.role,
    isActive: user.isActive !== false,
    createdAt: user.createdAt,
    updatedAt: user.updatedAt,
    lastLoginAt: user.lastLoginAt ?? null,
  };
}

export function listUsers() {
  return (db.data.users ?? []).map(toPublicUser);
}

export function getUserById(id) {
  const user = (db.data.users ?? []).find((u) => u.id === id) ?? null;
  return user ? toPublicUser(user) : null;
}

export async function createUser({ email, password, role, isActive = true }) {
  const emailNorm = normalizeEmail(email);
  const users = db.data.users ?? [];

  const exists = users.some((u) => normalizeEmail(u.email) === emailNorm);
  if (exists) {
    const err = new Error('Email already in use');
    err.statusCode = 409;
    throw err;
  }

  const ts = nowIso();
  const user = {
    id: crypto.randomUUID(),
    email: emailNorm,
    passwordHash: await hashPassword(String(password)),
    role,
    isActive,
    createdAt: ts,
    updatedAt: ts,
    lastLoginAt: null,
  };

  db.data.users = [user, ...users];
  await db.write();
  return toPublicUser(user);
}

export async function updateUser(id, patch) {
  const users = db.data.users ?? [];
  const idx = users.findIndex((u) => u.id === id);
  if (idx === -1) return null;

  const existing = users[idx];

  if (patch.email) {
    const emailNorm = normalizeEmail(patch.email);
    const exists = users.some((u) => u.id !== id && normalizeEmail(u.email) === emailNorm);
    if (exists) {
      const err = new Error('Email already in use');
      err.statusCode = 409;
      throw err;
    }
  }

  const next = { ...existing };
  if (patch.email) next.email = normalizeEmail(patch.email);
  if (patch.role) next.role = patch.role;
  if (typeof patch.isActive === 'boolean') next.isActive = patch.isActive;
  if (patch.password) next.passwordHash = await hashPassword(String(patch.password));
  next.updatedAt = nowIso();

  const nextUsers = users.slice();
  nextUsers[idx] = next;
  db.data.users = nextUsers;
  await db.write();

  return toPublicUser(next);
}

export function _getUserPrivateById(id) {
  return (db.data.users ?? []).find((u) => u.id === id) ?? null;
}


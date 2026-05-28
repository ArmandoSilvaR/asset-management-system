import crypto from 'node:crypto';
import { db } from '../database/db.js';

function nowIso() {
  return new Date().toISOString();
}

function normalizeName(name) {
  return String(name ?? '').trim();
}

function normalizeCode(code) {
  const c = String(code ?? '').trim();
  return c ? c.toUpperCase() : '';
}

function equalsIgnoreCase(a, b) {
  return String(a ?? '').trim().toLowerCase() === String(b ?? '').trim().toLowerCase();
}

export function listDepartments() {
  return db.data.departments ?? [];
}

export function getDepartmentById(id) {
  return (db.data.departments ?? []).find((d) => d.id === id) ?? null;
}

export async function createDepartment(input) {
  const departments = db.data.departments ?? [];
  const name = normalizeName(input.name);
  const code = input.code ? normalizeCode(input.code) : null;

  const nameExists = departments.some((d) => equalsIgnoreCase(d.name, name));
  if (nameExists) {
    const err = new Error('Department name already in use');
    err.statusCode = 409;
    throw err;
  }

  if (code) {
    const codeExists = departments.some((d) => d.code && normalizeCode(d.code) === code);
    if (codeExists) {
      const err = new Error('Department code already in use');
      err.statusCode = 409;
      throw err;
    }
  }

  const ts = nowIso();
  const department = {
    id: crypto.randomUUID(),
    name,
    code,
    description: input.description ?? null,
    isActive: typeof input.isActive === 'boolean' ? input.isActive : true,
    createdAt: ts,
    updatedAt: ts,
  };

  db.data.departments = [department, ...departments];
  await db.write();
  return department;
}

export async function updateDepartment(id, patch) {
  const departments = db.data.departments ?? [];
  const idx = departments.findIndex((d) => d.id === id);
  if (idx === -1) return null;

  const existing = departments[idx];
  const next = { ...existing };

  if (Object.prototype.hasOwnProperty.call(patch, 'name')) {
    const name = normalizeName(patch.name);
    const nameExists = departments.some((d) => d.id !== id && equalsIgnoreCase(d.name, name));
    if (nameExists) {
      const err = new Error('Department name already in use');
      err.statusCode = 409;
      throw err;
    }
    next.name = name;
  }

  if (Object.prototype.hasOwnProperty.call(patch, 'code')) {
    const code = patch.code ? normalizeCode(patch.code) : null;
    if (code) {
      const codeExists = departments.some((d) => d.id !== id && d.code && normalizeCode(d.code) === code);
      if (codeExists) {
        const err = new Error('Department code already in use');
        err.statusCode = 409;
        throw err;
      }
    }
    next.code = code;
  }

  if (Object.prototype.hasOwnProperty.call(patch, 'description')) {
    next.description = patch.description ?? null;
  }

  if (typeof patch.isActive === 'boolean') {
    next.isActive = patch.isActive;
  }

  next.updatedAt = nowIso();

  const nextDepartments = departments.slice();
  nextDepartments[idx] = next;
  db.data.departments = nextDepartments;
  await db.write();
  return next;
}


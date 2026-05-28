import crypto from 'node:crypto';
import { db } from '../database/db.js';

function nowIso() {
  return new Date().toISOString();
}

function normalizeCode(code) {
  return String(code ?? '').trim().toUpperCase();
}

export function listEmployees() {
  return db.data.employees ?? [];
}

export function getEmployeeById(id) {
  return (db.data.employees ?? []).find((e) => e.id === id) ?? null;
}

export async function createEmployee(input) {
  const employees = db.data.employees ?? [];

  if (input.employeeCode) {
    const code = normalizeCode(input.employeeCode);
    const exists = employees.some((e) => normalizeCode(e.employeeCode ?? '') === code);
    if (exists) {
      const err = new Error('Employee code already in use');
      err.statusCode = 409;
      throw err;
    }
  }

  const ts = nowIso();
  const employee = {
    id: crypto.randomUUID(),
    firstName: String(input.firstName ?? '').trim(),
    lastName: String(input.lastName ?? '').trim(),
    employeeCode: input.employeeCode ? normalizeCode(input.employeeCode) : null,
    jobTitle: input.jobTitle ? String(input.jobTitle).trim() : null,
    departmentId: input.departmentId ?? null,
    userId: input.userId ?? null,
    phone: input.phone ? String(input.phone).trim() : null,
    isActive: typeof input.isActive === 'boolean' ? input.isActive : true,
    createdAt: ts,
    updatedAt: ts,
  };

  db.data.employees = [employee, ...employees];
  await db.write();
  return employee;
}

export async function updateEmployee(id, patch) {
  const employees = db.data.employees ?? [];
  const idx = employees.findIndex((e) => e.id === id);
  if (idx === -1) return null;

  const existing = employees[idx];
  const next = { ...existing };

  if (Object.prototype.hasOwnProperty.call(patch, 'employeeCode')) {
    const code = patch.employeeCode ? normalizeCode(patch.employeeCode) : null;
    if (code) {
      const exists = employees.some(
        (e) => e.id !== id && normalizeCode(e.employeeCode ?? '') === code,
      );
      if (exists) {
        const err = new Error('Employee code already in use');
        err.statusCode = 409;
        throw err;
      }
    }
    next.employeeCode = code;
  }

  if (Object.prototype.hasOwnProperty.call(patch, 'firstName'))
    next.firstName = String(patch.firstName ?? '').trim();
  if (Object.prototype.hasOwnProperty.call(patch, 'lastName'))
    next.lastName = String(patch.lastName ?? '').trim();
  if (Object.prototype.hasOwnProperty.call(patch, 'jobTitle'))
    next.jobTitle = patch.jobTitle ? String(patch.jobTitle).trim() : null;
  if (Object.prototype.hasOwnProperty.call(patch, 'departmentId'))
    next.departmentId = patch.departmentId ?? null;
  if (Object.prototype.hasOwnProperty.call(patch, 'userId'))
    next.userId = patch.userId ?? null;
  if (Object.prototype.hasOwnProperty.call(patch, 'phone'))
    next.phone = patch.phone ? String(patch.phone).trim() : null;
  if (typeof patch.isActive === 'boolean') next.isActive = patch.isActive;

  next.updatedAt = nowIso();

  const nextEmployees = employees.slice();
  nextEmployees[idx] = next;
  db.data.employees = nextEmployees;
  await db.write();
  return next;
}

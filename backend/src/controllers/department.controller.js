import * as departmentService from '../services/department.service.js';
import { createLog } from '../services/log.service.js';

export async function listDepartmentsController(_req, res) {
  const departments = departmentService.listDepartments();
  res.json({ data: departments });
}

export async function getDepartmentController(req, res) {
  const department = departmentService.getDepartmentById(req.params.id);
  if (!department) {
    const err = new Error('Department not found');
    err.statusCode = 404;
    throw err;
  }
  res.json({ data: department });
}

export async function createDepartmentController(req, res) {
  const department = await departmentService.createDepartment(req.body);

  await createLog({
    actorUserId: req.user?.id ?? null,
    action: 'department.created',
    metadata: { departmentId: department.id, name: department.name, code: department.code ?? null },
  });

  res.status(201).json({ data: department });
}

export async function updateDepartmentController(req, res) {
  const before = departmentService.getDepartmentById(req.params.id);
  const department = await departmentService.updateDepartment(req.params.id, req.body);
  if (!department) {
    const err = new Error('Department not found');
    err.statusCode = 404;
    throw err;
  }

  await createLog({
    actorUserId: req.user?.id ?? null,
    action: 'department.updated',
    metadata: {
      departmentId: department.id,
      changed: {
        name: before?.name !== department.name ? { from: before?.name ?? null, to: department.name } : undefined,
        code: (before?.code ?? null) !== (department.code ?? null) ? { from: before?.code ?? null, to: department.code ?? null } : undefined,
        isActive:
          (before?.isActive ?? true) !== (department.isActive ?? true)
            ? { from: before?.isActive ?? true, to: department.isActive ?? true }
            : undefined,
      },
    },
  });

  res.json({ data: department });
}


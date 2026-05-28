import * as employeeService from '../services/employee.service.js';
import { createLog } from '../services/log.service.js';

export async function listEmployeesController(_req, res) {
  const employees = employeeService.listEmployees();
  res.json({ data: employees });
}

export async function getEmployeeController(req, res) {
  const employee = employeeService.getEmployeeById(req.params.id);
  if (!employee) {
    const err = new Error('Employee not found');
    err.statusCode = 404;
    throw err;
  }
  res.json({ data: employee });
}

export async function createEmployeeController(req, res) {
  const employee = await employeeService.createEmployee(req.body);

  await createLog({
    actorUserId: req.user.id,
    action: 'employee.created',
    metadata: {
      targetEmployeeId: employee.id,
      firstName: employee.firstName,
      lastName: employee.lastName,
      employeeCode: employee.employeeCode,
      departmentId: employee.departmentId,
      userId: employee.userId,
    },
  });

  res.status(201).json({ data: employee });
}

export async function updateEmployeeController(req, res) {
  const before = employeeService.getEmployeeById(req.params.id);
  const employee = await employeeService.updateEmployee(req.params.id, req.body);
  if (!employee) {
    const err = new Error('Employee not found');
    err.statusCode = 404;
    throw err;
  }

  await createLog({
    actorUserId: req.user.id,
    action: 'employee.updated',
    metadata: {
      targetEmployeeId: employee.id,
      changed: {
        firstName:
          before?.firstName !== employee.firstName
            ? { from: before?.firstName ?? null, to: employee.firstName }
            : undefined,
        lastName:
          before?.lastName !== employee.lastName
            ? { from: before?.lastName ?? null, to: employee.lastName }
            : undefined,
        isActive:
          before?.isActive !== employee.isActive
            ? { from: before?.isActive ?? true, to: employee.isActive }
            : undefined,
        departmentId:
          before?.departmentId !== employee.departmentId
            ? { from: before?.departmentId ?? null, to: employee.departmentId }
            : undefined,
        userId:
          before?.userId !== employee.userId
            ? { from: before?.userId ?? null, to: employee.userId }
            : undefined,
      },
    },
  });

  res.json({ data: employee });
}

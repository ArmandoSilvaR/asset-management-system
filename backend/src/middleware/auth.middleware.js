import { verifyToken } from '../utils/jwt.js';

export function requireAuth(req, _res, next) {
  const header = req.headers.authorization ?? '';
  const [type, token] = header.split(' ');

  if (type !== 'Bearer' || !token) {
    const err = new Error('Unauthorized');
    err.statusCode = 401;
    return next(err);
  }

  try {
    const payload = verifyToken(token);
    req.user = {
      id: payload.sub,
      role: payload.role,
    };
    return next();
  } catch {
    const err = new Error('Unauthorized');
    err.statusCode = 401;
    return next(err);
  }
}

export function requireRole(...roles) {
  return function requireRoleMiddleware(req, _res, next) {
    const role = req.user?.role;
    if (!role || !roles.includes(role)) {
      const err = new Error('Forbidden');
      err.statusCode = 403;
      return next(err);
    }
    return next();
  };
}


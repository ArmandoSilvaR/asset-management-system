import * as authService from '../services/auth.service.js';

export async function loginController(req, res) {
  const result = await authService.login({
    email: req.body.email,
    password: req.body.password,
    ip: req.ip ?? null,
    userAgent: req.headers['user-agent'] ?? null,
  });

  res.json({ data: result });
}

export async function meController(req, res) {
  const user = await authService.me(req.user.id);
  res.json({ data: user });
}


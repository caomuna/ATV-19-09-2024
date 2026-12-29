import { Router } from 'express';
import jwt from 'jsonwebtoken';
import { z } from 'zod';
import { config } from '../config';
import { createSession, revokeSession } from '../services/session.services';
import { createUser, findUserByUsername, verifyPassword } from '../services/user.services';
import { requireAuth } from '../middleware/auth.middleware';
import { AuthenticatedRequest } from '../types';

export const authRouter = Router();
const credentialsSchema = z.object({
  username: z.string().trim().min(3).max(30),
  password: z.string().min(8).max(72).refine(value => Buffer.byteLength(value, 'utf8') <= 72, 'A senha deve ter no máximo 72 bytes.')
});
const registerSchema = z.object({
  name: z.string().trim().min(2).max(80),
  email: z.string().trim().email().max(254),
  username: z.string().trim().min(3).max(30).regex(/^[a-zA-Z0-9_.-]+$/),
  password: z.string().min(8).max(72).regex(/[A-Za-z]/, 'A senha deve conter ao menos uma letra').regex(/[0-9]/, 'A senha deve conter ao menos um número').refine(value => Buffer.byteLength(value, 'utf8') <= 72, 'A senha deve ter no máximo 72 bytes.')
});
function durationSeconds(value: string): number {
  const match = /^(\d+)([smhd])$/.exec(value);
  if (!match) throw new Error('JWT_EXPIRES_IN inválido.');
  const amount = Number(match[1]);
  const unit = match[2];
  return amount * (unit === 's' ? 1 : unit === 'm' ? 60 : unit === 'h' ? 3600 : 86400);
}

const cookieOptions = {
  httpOnly: true,
  secure: config.COOKIE_SECURE,
  sameSite: 'strict' as const,
  path: '/',
  maxAge: durationSeconds(config.JWT_EXPIRES_IN) * 1000
};

function validationMessage(error: z.ZodError): string {
  return error.issues[0]?.message ?? 'Dados inválidos.';
}

authRouter.post('/register', async (req, res, next) => {
  const parsed = registerSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: validationMessage(parsed.error) });
  try {
    const user = await createUser(parsed.data);
    return res.status(201).json({ message: 'Conta criada com sucesso.', user });
  } catch (error) {
    if (error instanceof Error && error.message.includes('UNIQUE constraint failed')) {
      return res.status(409).json({ error: 'Este usuário ou e-mail já está cadastrado.' });
    }
    return next(error);
  }
});

authRouter.post('/login', async (req, res, next) => {
  const parsed = credentialsSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: validationMessage(parsed.error) });
  try {
    const user = await findUserByUsername(parsed.data.username);
    const valid = user ? await verifyPassword(parsed.data.password, user.password_hash) : false;
    if (!user || !valid) return res.status(401).json({ error: 'Usuário ou senha inválidos.' });

    const expiresAt = Math.floor(Date.now() / 1000) + durationSeconds(config.JWT_EXPIRES_IN);
    const sessionId = await createSession(user.id, expiresAt);
    const token = jwt.sign({ jti: sessionId }, config.JWT_SECRET, {
      algorithm: 'HS256', subject: String(user.id), expiresIn: durationSeconds(config.JWT_EXPIRES_IN)
    });
    res.cookie('auth_token', token, cookieOptions);
    return res.json({ message: 'Login realizado com sucesso.', user: {
      id: user.id, name: user.name, email: user.email, username: user.username
    } });
  } catch (error) { return next(error); }
});

authRouter.get('/me', requireAuth, (req, res) => {
  const user = (req as AuthenticatedRequest).user;
  return res.json({ user });
});

authRouter.post('/logout', requireAuth, async (req, res, next) => {
  try {
    const sessionId = (req as AuthenticatedRequest).sessionId;
    if (sessionId) await revokeSession(sessionId);
    res.clearCookie('auth_token', { httpOnly: true, secure: config.COOKIE_SECURE, sameSite: 'strict', path: '/' });
    return res.status(204).send();
  } catch (error) { return next(error); }
});

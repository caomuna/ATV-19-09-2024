import express, { ErrorRequestHandler } from 'express';
import cookieParser from 'cookie-parser';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import path from 'node:path';
import { authRouter } from './routes/auth.routes';
import { userRouter } from './routes/user.routes';

export const app = express();
app.disable('x-powered-by');
app.use(helmet());
app.use(express.json({ limit: '10kb' }));
app.use(cookieParser());
app.use('/api/auth', rateLimit({ windowMs: 15 * 60 * 1000, limit: 100, standardHeaders: 'draft-7', legacyHeaders: false }));
app.use('/api/auth/login', rateLimit({ windowMs: 15 * 60 * 1000, limit: 10, standardHeaders: 'draft-7', legacyHeaders: false, message: { error: 'Muitas tentativas. Aguarde alguns minutos e tente novamente.' } }));
app.use('/api/auth', authRouter);
app.use('/api/users', userRouter);
app.use(express.static(path.resolve(process.cwd(), 'public')));
app.get('/api/health', (_req, res) => res.json({ status: 'ok', service: 'auth-api' }));
app.get('*', (_req, res) => res.sendFile(path.resolve(process.cwd(), 'public/index.html')));

const errorHandler: ErrorRequestHandler = (error, _req, res, _next) => {
  console.error(error);
  if (res.headersSent) return;
  return res.status(500).json({ error: 'Erro interno do servidor.' });
};
app.use(errorHandler);

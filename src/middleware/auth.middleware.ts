import { NextFunction, Request, Response } from 'express';
import jwt, { JwtPayload } from 'jsonwebtoken';
import { config } from '../config';
import { getDatabase } from '../database';
import { AuthenticatedRequest, PublicUser } from '../types';

export async function requireAuth(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const token = req.cookies?.auth_token as string | undefined;
    if (!token) {
      res.status(401).json({ error: 'Autenticação necessária.' });
      return;
    }

    const decoded = jwt.verify(token, config.JWT_SECRET, { algorithms: ['HS256'] }) as JwtPayload;
    if (typeof decoded.sub !== 'string' || typeof decoded.jti !== 'string') {
      res.status(401).json({ error: 'Sessão inválida ou expirada.' });
      return;
    }

    const db = await getDatabase();
    const user = await db.get<PublicUser>(
      'SELECT id, name, email, username, created_at FROM users WHERE id = ?', Number(decoded.sub)
    );
    const session = await db.get<{ id: string }>(
      'SELECT id FROM sessions WHERE id = ? AND user_id = ? AND expires_at > ?',
      [decoded.jti, Number(decoded.sub), Math.floor(Date.now() / 1000)]
    );

    if (!user || !session) {
      res.status(401).json({ error: 'Sessão inválida ou expirada.' });
      return;
    }

    const authenticated = req as AuthenticatedRequest;
    authenticated.user = user;
    authenticated.sessionId = decoded.jti;
    next();
  } catch {
    res.status(401).json({ error: 'Sessão inválida ou expirada.' });
  }
}

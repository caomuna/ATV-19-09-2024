import { randomUUID } from 'node:crypto';
import { getDatabase } from '../database';

export async function createSession(userId: number, expiresAt: number): Promise<string> {
  const db = await getDatabase();
  const id = randomUUID();
  await db.run('INSERT INTO sessions (id, user_id, expires_at) VALUES (?, ?, ?)', [id, userId, expiresAt]);
  return id;
}

export async function isSessionActive(id: string, userId: number): Promise<boolean> {
  const db = await getDatabase();
  const session = await db.get<{ id: string }>(
    'SELECT id FROM sessions WHERE id = ? AND user_id = ? AND expires_at > ?',
    [id, userId, Math.floor(Date.now() / 1000)]
  );
  return Boolean(session);
}

export async function revokeSession(id: string): Promise<void> {
  const db = await getDatabase();
  await db.run('DELETE FROM sessions WHERE id = ?', id);
}

export async function removeExpiredSessions(): Promise<void> {
  const db = await getDatabase();
  await db.run('DELETE FROM sessions WHERE expires_at <= ?', Math.floor(Date.now() / 1000));
}

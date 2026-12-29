import bcrypt from 'bcryptjs';
import { getDatabase } from '../database';
import { config } from '../config';
import { PublicUser } from '../types';

export interface CreateUserInput {
  name: string;
  email: string;
  username: string;
  password: string;
}

export async function createUser(input: CreateUserInput): Promise<PublicUser> {
  const db = await getDatabase();
  const passwordHash = await bcrypt.hash(input.password, config.BCRYPT_ROUNDS);
  const result = await db.run(
    'INSERT INTO users (name, email, username, password_hash) VALUES (?, ?, ?, ?)',
    [input.name.trim(), input.email.trim().toLowerCase(), input.username.trim().toLowerCase(), passwordHash]
  );
  const user = await db.get<PublicUser>('SELECT id, name, email, username, created_at FROM users WHERE id = ?', result.lastID);
  if (!user) throw new Error('Não foi possível recuperar o usuário criado.');
  return user;
}

export async function findUserByUsername(username: string): Promise<(PublicUser & { password_hash: string }) | undefined> {
  const db = await getDatabase();
  return db.get('SELECT id, name, email, username, password_hash, created_at FROM users WHERE username = ? COLLATE NOCASE', username.trim());
}

export async function verifyPassword(password: string, passwordHash: string): Promise<boolean> {
  return bcrypt.compare(password, passwordHash);
}

export async function listUsers(): Promise<Array<Pick<PublicUser, 'id' | 'name' | 'username' | 'created_at'>>> {
  const db = await getDatabase();
  return db.all('SELECT id, name, username, created_at FROM users ORDER BY id ASC');
}

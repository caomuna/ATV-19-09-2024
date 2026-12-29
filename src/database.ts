import fs from 'node:fs';
import path from 'node:path';
import { Database, open } from 'sqlite';
import sqlite3 from 'sqlite3';
import { config } from './config';

let connection: Promise<Database> | undefined;

export function getDatabase(): Promise<Database> {
  if (!connection) {
    connection = (async () => {
      const filename = config.DATABASE_FILE;
      if (filename !== ':memory:') fs.mkdirSync(path.dirname(path.resolve(filename)), { recursive: true });
      const db = await open({ filename, driver: sqlite3.Database });
      await db.exec('PRAGMA foreign_keys = ON;');
      await db.exec('PRAGMA journal_mode = WAL;');
      await db.exec(`
        CREATE TABLE IF NOT EXISTS users (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          name TEXT NOT NULL,
          email TEXT NOT NULL UNIQUE COLLATE NOCASE,
          username TEXT NOT NULL UNIQUE COLLATE NOCASE,
          password_hash TEXT NOT NULL,
          created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
        );
        CREATE TABLE IF NOT EXISTS sessions (
          id TEXT PRIMARY KEY,
          user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
          expires_at INTEGER NOT NULL,
          created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
        );
        CREATE INDEX IF NOT EXISTS idx_sessions_user_id ON sessions(user_id);
        CREATE INDEX IF NOT EXISTS idx_sessions_expires_at ON sessions(expires_at);
      `);
      return db;
    })();
  }
  return connection;
}

export async function closeDatabase(): Promise<void> {
  if (!connection) return;
  const db = await connection;
  await db.close();
  connection = undefined;
}

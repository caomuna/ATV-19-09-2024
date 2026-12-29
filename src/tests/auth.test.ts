import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import fs from 'node:fs';
import path from 'node:path';

process.env.NODE_ENV = 'test';
process.env.DATABASE_FILE = './data/test-auth.sqlite';
process.env.JWT_SECRET = 'test-secret-that-is-long-enough-for-jwt';

const { app } = require('../app') as typeof import('../app');
const { getDatabase, closeDatabase } = require('../database') as typeof import('../database');
const dbFile = path.resolve(process.cwd(), process.env.DATABASE_FILE);

before(async () => {
  fs.mkdirSync(path.dirname(dbFile), { recursive: true });
  if (fs.existsSync(dbFile)) fs.unlinkSync(dbFile);
  await getDatabase();
});
after(async () => {
  await closeDatabase();
  for (const suffix of ['', '-shm', '-wal']) if (fs.existsSync(dbFile + suffix)) fs.unlinkSync(dbFile + suffix);
});

test('health endpoint responds successfully', async () => {
  const response = await request(app).get('/api/health');
  assert.equal(response.status, 200);
  assert.equal(response.body.status, 'ok');
});

test('registration validates input and stores a hashed password', async () => {
  const invalid = await request(app).post('/api/auth/register').send({ username: 'ab', password: '123' });
  assert.equal(invalid.status, 400);
  const response = await request(app).post('/api/auth/register').send({
    name: 'Pessoa Teste', email: 'teste@example.com', username: 'pessoa.teste', password: 'SenhaForte123'
  });
  assert.equal(response.status, 201);
  const db = await getDatabase();
  const stored = await db.get<{ password_hash: string }>('SELECT password_hash FROM users WHERE username = ?', 'pessoa.teste');
  assert.ok(stored?.password_hash.startsWith('$2'));
  assert.notEqual(stored?.password_hash, 'SenhaForte123');
});

test('login, protected profile and logout work as expected', async () => {
  const agent = request.agent(app);
  const login = await agent.post('/api/auth/login').send({ username: 'pessoa.teste', password: 'SenhaForte123' });
  assert.equal(login.status, 200);
  assert.ok(login.headers['set-cookie']);
  const profile = await agent.get('/api/auth/me');
  assert.equal(profile.status, 200);
  assert.equal(profile.body.user.username, 'pessoa.teste');
  assert.equal('password_hash' in profile.body.user, false);
  const logout = await agent.post('/api/auth/logout');
  assert.equal(logout.status, 204);
  const afterLogout = await agent.get('/api/auth/me');
  assert.equal(afterLogout.status, 401);
});

test('invalid credentials are rejected', async () => {
  const response = await request(app).post('/api/auth/login').send({ username: 'pessoa.teste', password: 'senha-errada' });
  assert.equal(response.status, 401);
});

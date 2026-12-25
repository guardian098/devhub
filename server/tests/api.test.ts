import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { once } from 'node:events';
import type { Server } from 'node:http';
import { Client, type Pool } from 'pg';
import dotenv from 'dotenv';

// Тесты идут в отдельную БД devhub_test и не трогают рабочую devhub.
process.env.DOTENV_CONFIG_QUIET = 'true';
dotenv.config();

const database = 'devhub_test';
const schemaPath = path.resolve('..', 'database', 'schema.sql');
const uploadsDir = fs.mkdtempSync(path.join(os.tmpdir(), 'devhub-test-'));

const connection = {
  host: process.env.DB_HOST || 'localhost',
  port: Number(process.env.DB_PORT || 5432),
  user: process.env.DB_USER || 'postgres',
  password: process.env.DB_PASSWORD || '',
};

interface TestUser {
  id: number;
  username: string;
  password: string;
  token: string;
}

interface ApiOptions {
  method?: string;
  token?: string;
  json?: unknown;
  rawBody?: string;
  contentType?: string;
}

let server: Server;
let pool: Pool;
let baseUrl = '';
let alice: TestUser;
let bob: TestUser;
let admin: TestUser;
let projectId = 0;

async function api<T = any>(
  pathname: string,
  options: ApiOptions = {},
): Promise<{ status: number; body: T; headers: Headers }> {
  const headers: Record<string, string> = {};

  if (options.token) headers.Authorization = `Bearer ${options.token}`;

  let body: string | undefined;

  if (options.rawBody !== undefined) {
    body = options.rawBody;
    if (options.contentType) headers['Content-Type'] = options.contentType;
  } else if (options.json !== undefined) {
    body = JSON.stringify(options.json);
    headers['Content-Type'] = 'application/json';
  }

  const response = await fetch(baseUrl + pathname, {
    method: options.method ?? 'GET',
    headers,
    body,
  });

  const text = await response.text();
  let parsed: unknown = null;

  try {
    parsed = text ? JSON.parse(text) : null;
  } catch {
    parsed = text;
  }

  return { status: response.status, body: parsed as T, headers: response.headers };
}

async function register(username: string, language: 'ru' | 'en' = 'ru') {
  const password = 'secret123';
  const response = await api('/api/auth/register', {
    method: 'POST',
    json: {
      username,
      email: `${username}@test.local`,
      password,
      language,
    },
  });

  assert.equal(response.status, 201, JSON.stringify(response.body));

  return {
    id: response.body.user.id as number,
    username,
    password,
    token: response.body.token as string,
  };
}

async function withPostgres<T>(
  databaseName: string,
  callback: (client: Client) => Promise<T>,
): Promise<T> {
  const client = new Client({ ...connection, database: databaseName });
  await client.connect();

  try {
    return await callback(client);
  } finally {
    await client.end();
  }
}

before(async () => {
  await withPostgres('postgres', async (client) => {
    await client.query(
      `SELECT pg_terminate_backend(pid) FROM pg_stat_activity
       WHERE datname = $1 AND pid <> pg_backend_pid()`,
      [database],
    );
    await client.query(`DROP DATABASE IF EXISTS "${database}"`);
    await client.query(`CREATE DATABASE "${database}"`);
  });

  await withPostgres(database, async (client) => {
    await client.query(fs.readFileSync(schemaPath, 'utf8'));
  });

  process.env.DB_NAME = database;
  process.env.NODE_ENV = 'test';
  process.env.UPLOADS_DIR = uploadsDir;
  process.env.JWT_SECRET =
    process.env.JWT_SECRET || 'devhub-test-secret-0123456789';

  const [{ createApp }, db] = await Promise.all([
    import('../src/app'),
    import('../src/config/db'),
  ]);

  pool = db.pool;
  server = createApp().listen(0, '127.0.0.1');
  await once(server, 'listening');

  const address = server.address();
  assert.ok(address && typeof address === 'object');
  baseUrl = `http://127.0.0.1:${address.port}`;

  alice = await register('alice', 'en');
  bob = await register('bob');
  admin = await register('admin');
  await pool.query("UPDATE users SET role = 'admin' WHERE id = $1", [admin.id]);
});

after(async () => {
  if (server) {
    server.closeAllConnections();
    await new Promise<void>((resolve) => server.close(() => resolve()));
  }

  if (pool) await pool.end();
  fs.rmSync(uploadsDir, { recursive: true, force: true });

  await withPostgres('postgres', async (client) => {
    await client.query(
      `SELECT pg_terminate_backend(pid) FROM pg_stat_activity
       WHERE datname = $1 AND pid <> pg_backend_pid()`,
      [database],
    );
    await client.query(`DROP DATABASE IF EXISTS "${database}"`);
  });
});

test('health check works', async () => {
  const response = await api('/api/health');
  assert.equal(response.status, 200);
  assert.equal(response.body.status, 'ok');
});

test('auth: register, duplicate, login and current user', async () => {
  const carol = await register('carol', 'en');

  const duplicate = await api('/api/auth/register', {
    method: 'POST',
    json: {
      username: 'carol',
      email: 'other@test.local',
      password: 'secret123',
    },
  });
  assert.equal(duplicate.status, 409);
  assert.equal(duplicate.body.code, 'USER_EXISTS');

  const login = await api('/api/auth/login', {
    method: 'POST',
    json: { username: 'carol', password: 'secret123' },
  });
  assert.equal(login.status, 200);
  assert.equal(login.body.user.language, 'en');
  assert.equal(login.body.user.username, 'carol');

  const me = await api('/api/auth/me', { token: carol.token });
  assert.equal(me.status, 200);
  assert.equal(me.body.user.id, carol.id);

  const guest = await api('/api/auth/me');
  assert.equal(guest.status, 401);
  assert.equal(guest.body.code, 'UNAUTHORIZED');
});

test('auth: invalid registration data is rejected', async () => {
  const response = await api('/api/auth/register', {
    method: 'POST',
    json: { username: 'x', email: 'bad', password: '1' },
  });

  assert.equal(response.status, 400);
  assert.equal(response.body.code, 'VALIDATION_ERROR');
});

test('profile: update and validation', async () => {
  const updated = await api('/api/profile/me', {
    method: 'PUT',
    token: alice.token,
    json: { bio: 'Hello', language: 'ru' },
  });

  assert.equal(updated.status, 200);
  assert.equal(updated.body.user.bio, 'Hello');
  assert.equal(updated.body.user.language, 'ru');

  const invalid = await api('/api/profile/me', {
    method: 'PUT',
    token: alice.token,
    json: { email: 'not-an-email' },
  });
  assert.equal(invalid.status, 400);
  assert.equal(invalid.body.code, 'VALIDATION_ERROR');
});

test('admin: ban blocks access immediately, unban restores it', async () => {
  const forbidden = await api('/api/admin/users', { token: bob.token });
  assert.equal(forbidden.status, 403);

  const banned = await api(`/api/admin/users/${bob.id}/ban`, {
    method: 'PATCH',
    token: admin.token,
    json: { banned: true },
  });
  assert.equal(banned.status, 200);

  const blocked = await api('/api/auth/me', { token: bob.token });
  assert.equal(blocked.status, 403);
  assert.equal(blocked.body.code, 'BANNED');

  const selfBan = await api(`/api/admin/users/${admin.id}/ban`, {
    method: 'PATCH',
    token: admin.token,
    json: { banned: true },
  });
  assert.equal(selfBan.status, 400);
  assert.equal(selfBan.body.code, 'CANNOT_BAN_SELF');

  const unbanned = await api(`/api/admin/users/${bob.id}/ban`, {
    method: 'PATCH',
    token: admin.token,
    json: { banned: false },
  });
  assert.equal(unbanned.status, 200);

  const restored = await api('/api/auth/me', { token: bob.token });
  assert.equal(restored.status, 200);
});

test('projects: draft is hidden, publishing exposes the project', async () => {
  const created = await api('/api/projects', {
    method: 'POST',
    token: alice.token,
    json: {
      title: 'Test Game',
      short_desc: 'Short description',
      screenshots: ['/uploads/a.png', '/uploads/a.png'],
    },
  });

  assert.equal(created.status, 201);
  assert.equal(created.body.project.status, 'draft');
  assert.equal(created.body.project.screenshots.length, 1);
  projectId = created.body.project.id;

  const guestDraft = await api(`/api/projects/${projectId}`);
  assert.equal(guestDraft.status, 404);

  const otherEdit = await api(`/api/projects/${projectId}`, {
    method: 'PUT',
    token: bob.token,
    json: { short_desc: 'Hijacked' },
  });
  assert.equal(otherEdit.status, 403);

  const published = await api(`/api/projects/${projectId}/status`, {
    method: 'PATCH',
    token: alice.token,
    json: { status: 'published' },
  });
  assert.equal(published.body.project.status, 'published');

  const search = await api('/api/projects?search=Test%20Game');
  assert.equal(search.status, 200);
  assert.equal(search.body.total, 1);
  assert.equal(search.body.projects[0].id, projectId);
});

test('likes: a repeated like does not change the counter', async () => {
  const first = await api(`/api/projects/${projectId}/like`, {
    method: 'POST',
    token: bob.token,
  });
  assert.equal(first.body.likes_count, 1);

  const second = await api(`/api/projects/${projectId}/like`, {
    method: 'POST',
    token: bob.token,
  });
  assert.equal(second.body.likes_count, 1);

  const liked = await api('/api/projects/liked', { token: bob.token });
  assert.equal(liked.body.projects[0].id, projectId);

  const removed = await api(`/api/projects/${projectId}/like`, {
    method: 'DELETE',
    token: bob.token,
  });
  assert.equal(removed.body.likes_count, 0);
});

test('comments: one-level replies, permissions and cascade delete', async () => {
  const guest = await api(`/api/projects/${projectId}/comments`, {
    method: 'POST',
    json: { content: 'Guest' },
  });
  assert.equal(guest.status, 401);

  const root = await api(`/api/projects/${projectId}/comments`, {
    method: 'POST',
    token: bob.token,
    json: { content: 'Root comment' },
  });
  assert.equal(root.status, 201);

  const reply = await api(`/api/projects/${projectId}/comments`, {
    method: 'POST',
    token: alice.token,
    json: { content: 'Reply', parent_id: root.body.comment.id },
  });
  assert.equal(reply.status, 201);

  const nested = await api(`/api/projects/${projectId}/comments`, {
    method: 'POST',
    token: bob.token,
    json: { content: 'Nested', parent_id: reply.body.comment.id },
  });
  assert.equal(nested.status, 400);
  assert.equal(nested.body.code, 'REPLY_DEPTH');

  const foreignEdit = await api(
    `/api/projects/${projectId}/comments/${root.body.comment.id}`,
    { method: 'PATCH', token: alice.token, json: { content: 'Edit' } },
  );
  assert.equal(foreignEdit.status, 403);

  const deleted = await api(
    `/api/projects/${projectId}/comments/${root.body.comment.id}`,
    { method: 'DELETE', token: bob.token },
  );
  assert.equal(deleted.status, 200);
  assert.deepEqual(
    new Set(deleted.body.deleted_ids),
    new Set([root.body.comment.id, reply.body.comment.id]),
  );

  const list = await api(`/api/projects/${projectId}/comments`);
  assert.deepEqual(list.body.comments, []);
});

test('devlog: drafts are hidden, publishing and pinning work', async () => {
  const forbidden = await api(`/api/projects/${projectId}/devlogs`, {
    method: 'POST',
    token: bob.token,
    json: { title: 'Bob entry', content: 'Text' },
  });
  assert.equal(forbidden.status, 403);

  const tooMany = await api(`/api/projects/${projectId}/devlogs`, {
    method: 'POST',
    token: alice.token,
    json: {
      title: 'Too many images',
      content: 'Text',
      images: Array.from({ length: 6 }, (_, i) => `/uploads/${i}.png`),
    },
  });
  assert.equal(tooMany.status, 400);

  const created = await api(`/api/projects/${projectId}/devlogs`, {
    method: 'POST',
    token: alice.token,
    json: {
      title: 'First entry',
      content: 'Entry text',
      images: ['/uploads/1.png', '/uploads/1.png'],
    },
  });
  assert.equal(created.status, 201);
  assert.equal(created.body.devlog.images.length, 1);

  const guestDraft = await api(`/api/projects/${projectId}/devlogs`);
  assert.equal(guestDraft.body.devlogs.length, 0);

  const published = await api(
    `/api/projects/${projectId}/devlogs/${created.body.devlog.id}/status`,
    { method: 'PATCH', token: alice.token, json: { status: 'published' } },
  );
  assert.equal(published.status, 200);

  const pinned = await api(
    `/api/projects/${projectId}/devlogs/${created.body.devlog.id}/pin`,
    { method: 'PATCH', token: alice.token, json: { is_pinned: true } },
  );
  assert.equal(pinned.body.devlog.is_pinned, true);

  const guestList = await api(`/api/projects/${projectId}/devlogs`);
  assert.equal(guestList.body.devlogs.length, 1);
});

test('stability: stable codes for unknown routes and malformed input', async () => {
  const notFound = await api('/api/does-not-exist');
  assert.equal(notFound.status, 404);
  assert.equal(notFound.body.code, 'NOT_FOUND');

  const invalidId = await api('/api/projects/abc');
  assert.equal(invalidId.status, 400);
  assert.equal(invalidId.body.code, 'VALIDATION_ERROR');

  const badJson = await api('/api/auth/login', {
    method: 'POST',
    rawBody: '{"username":',
    contentType: 'application/json',
  });
  assert.equal(badJson.status, 400);
  assert.equal(badJson.body.code, 'VALIDATION_ERROR');

  const badToken = await api('/api/auth/me', { token: 'not-a-jwt' });
  assert.equal(badToken.status, 401);
  assert.equal(badToken.body.code, 'UNAUTHORIZED');

  const health = await api('/api/health');
  assert.equal(health.headers.get('x-powered-by'), null);
});

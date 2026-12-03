import test from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';

// This test may only target the local Wrangler instance, never production.
const base = 'http://127.0.0.1:8796/api';
async function call(path, { method = 'GET', token, body } = {}) {
  const response = await fetch(base + path, { method, headers: { 'content-type': 'application/json', ...(token ? { authorization: `Bearer ${token}` } : {}) }, body: body && JSON.stringify(body) });
  return { status: response.status, body: await response.json() };
}

test('Worker connects to isolated local MongoDB and enforces account isolation', async () => {
  assert.equal((await call('/health')).body.database, 'connected');
  const password = 'local-test-password-2026';
  const register = () => call('/auth/register', { method: 'POST', body: { name: 'Worker QA', email: `${randomUUID()}@example.invalid`, password } });
  const a = await register();
  const b = await register();
  assert.equal(a.status, 201);
  assert.equal(b.status, 201);
  assert.equal((await call('/tasks')).status, 401);
  assert.equal((await call('/tasks', { token: 'invalid' })).status, 401);
  const created = await call('/tasks', { method: 'POST', token: a.body.token, body: { title: 'Worker isolation test', scheduledDate: '2026-11-30' } });
  assert.equal(created.status, 201);
  assert.equal((await call('/tasks', { token: a.body.token })).body.tasks.length, 1);
  assert.equal((await call('/tasks', { token: b.body.token })).body.tasks.length, 0);
  assert.equal((await call(`/tasks/${created.body.task._id}`, { method: 'PATCH', token: b.body.token, body: { title: 'unauthorized' } })).status, 404);
});

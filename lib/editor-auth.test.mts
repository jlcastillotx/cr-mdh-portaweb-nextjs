import assert from 'node:assert/strict';
import test from 'node:test';
import {
  createDevEditorSession,
  parseEditorSession,
} from './editor-auth-session.ts';

test('development editor sessions are signed and cannot be altered', () => {
  process.env.CANVAS_EDITOR_DEV_AUTH = 'true';
  process.env.AUTH_SECRET = 'test-secret-with-more-than-thirty-two-bytes';
  process.env.CANVAS_EDITOR_DEV_ISSUER = 'http://localhost:3000';
  process.env.CANVAS_EDITOR_DEV_SUBJECT = 'local-editor';

  const session = createDevEditorSession();
  assert.deepEqual(parseEditorSession(session.value), {
    issuer: 'http://localhost:3000',
    subject: 'local-editor',
  });
  assert.equal(parseEditorSession(`${session.value}x`), null);

  process.env.CANVAS_EDITOR_DEV_AUTH = 'false';
  assert.equal(parseEditorSession(session.value), null);
});

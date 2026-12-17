import assert from 'node:assert/strict';
import { createHash, createHmac } from 'node:crypto';
import test from 'node:test';
import { createCanvasBridgeAssertion } from './canvas-bridge.ts';

test('bridge assertions bind the exact method, path, and body', () => {
  const key = 'bridge-test-secret-with-at-least-thirty-two-bytes';
  process.env.CANVAS_SITE_URL = 'http://localhost:8080';
  process.env.NEXTJS_CANVAS_BRIDGE_KEY_ID = 'local-test';
  process.env.NEXTJS_CANVAS_BRIDGE_KEYS = JSON.stringify({ 'local-test': key });
  process.env.NEXTJS_CANVAS_BRIDGE_AUDIENCE = 'canvas-bridge-test';

  const body = JSON.stringify({ action: 'save_draft', components: [] });
  const token = createCanvasBridgeAssertion(
    { issuer: 'http://localhost:3000', subject: 'local-editor' },
    'PATCH',
    '/api/canvas-bridge/pages/42',
    body,
  );
  const [header, claims, signature] = token.split('.');
  const decodedClaims = JSON.parse(
    Buffer.from(claims, 'base64url').toString('utf8'),
  );

  assert.equal(decodedClaims.method, 'PATCH');
  assert.equal(decodedClaims.path, '/api/canvas-bridge/pages/42');
  assert.equal(
    decodedClaims.body_sha256,
    createHash('sha256').update(body).digest('hex'),
  );
  assert.equal(decodedClaims.aud, 'canvas-bridge-test');
  assert.equal(
    signature,
    createHmac('sha256', key)
      .update(`${header}.${claims}`)
      .digest('base64url'),
  );
});

'use strict';

const { test } = require('node:test');
const assert = require('node:assert');
const { server } = require('../server.js');

test('GET /api/health responde 200', async () => {
  await new Promise((resolve) => server.listen(0, resolve));
  try {
    const { port } = server.address();
    const res = await fetch(`http://127.0.0.1:${port}/api/health`);
    assert.strictEqual(res.status, 200);
    assert.deepStrictEqual(await res.json(), { estado: 'ok' });
  } finally {
    server.close();
  }
});

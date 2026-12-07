import { test } from 'node:test';
import assert from 'node:assert/strict';

process.env.SESION_SECRETO = 'secreto-de-prueba-con-mas-de-32-caracteres-123';
const { sellar, abrir } = await import('../lib/sesion.js');
const { rutasAfectadas } = await import('../lib/purga.js');

test('una sesión sellada se abre con el mismo secreto', () => {
  const v = sellar({ correo: 'ana@hacienda.go.cr' });
  assert.equal(abrir(v).correo, 'ana@hacienda.go.cr');
});

test('una sesión alterada o vencida no se acepta', () => {
  const v = sellar({ correo: 'ana@hacienda.go.cr' });
  const [datos, firma] = v.split('.');
  const otro = Buffer.from(JSON.stringify({ correo: 'intruso@x.com', exp: 9999999999 })).toString('base64url');
  assert.equal(abrir(`${otro}.${firma}`), null);
  // Firma alterada: se cambia su primer carácter por otro distinto (con una letra fija, 1 de cada 64 firmas ya
  // empieza por ella y la prueba fallaba al azar).
  assert.equal(abrir(`${datos}.${firma[0] === 'x' ? 'y' : 'x'}${firma.slice(1)}`), null);
  assert.equal(abrir(sellar({ correo: 'a@b.c' }, 60, Date.now() - 120000)), null);
  assert.equal(abrir('basura'), null);
});

test('publicar un nodo purga su página y la portada', () => {
  assert.deepEqual(rutasAfectadas('12'), ['/', '/node/12']);
});

test('purga: una o las dos CDN según PURGA_PROVEEDOR', async () => {
  const { proveedoresPurga, purgar } = await import('../lib/purga.js');
  assert.deepEqual(proveedoresPurga('cloudfront'), ['cloudfront']);
  assert.deepEqual(proveedoresPurga('akamai,cloudfront'), ['akamai', 'cloudfront']);
  assert.deepEqual(proveedoresPurga(' akamai , akamai '), ['akamai']);
  assert.deepEqual(proveedoresPurga('ninguno'), []);
  assert.deepEqual(proveedoresPurga(undefined), []);
  // CloudFront sin distribución falla, pero Akamai se intenta igual y el error nombra la CDN que falló.
  const antes = process.env.PURGA_CLOUDFRONT_ID;
  delete process.env.PURGA_CLOUDFRONT_ID;
  await assert.rejects(purgar(['/'], ['akamai', 'cloudfront']), /cloudfront: PURGA_CLOUDFRONT_ID/);
  if (antes !== undefined) process.env.PURGA_CLOUDFRONT_ID = antes;
  const r = await purgar(['/'], ['akamai']);
  assert.equal(r.proveedores[0].proveedor, 'akamai');
});

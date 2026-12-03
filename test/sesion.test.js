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
  assert.equal(abrir(`${datos}.x${firma.slice(1)}`), null);
  assert.equal(abrir(sellar({ correo: 'a@b.c' }, 60, Date.now() - 120000)), null);
  assert.equal(abrir('basura'), null);
});

test('publicar un nodo purga su página y la portada', () => {
  assert.deepEqual(rutasAfectadas('12'), ['/', '/node/12']);
});

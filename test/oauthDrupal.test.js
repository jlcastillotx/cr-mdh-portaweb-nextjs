// Modo drupal del portal de editores: sesión cifrada, PKCE, URL de autorización, tokens y renovación. Sin red:
// fetch simulado.
import { test } from 'node:test';
import assert from 'node:assert/strict';

process.env.SESION_SECRETO = 'secreto-de-prueba-con-mas-de-32-caracteres-123';
process.env.DRUPAL_BASE_URL = 'http://drupal.interno:8081/';
process.env.DRUPAL_OAUTH_CLIENT_ID = 'portal-editores';
process.env.DRUPAL_OAUTH_CLIENT_SECRET = 'secreto-cliente';

const sesion = await import('../lib/sesion.js');
const oauth = await import('../lib/oauthDrupal.js');
const { sesionValidaParaModo } = await import('../lib/identidad.js');
const editorial = await import('../lib/editorial.js');

// Tamaños parecidos a los de simple_oauth: JWT RS256 (~1,2 KB) y refresh token cifrado en hexadecimal (~0,8 KB).
const azar = (n, alfabeto) => Array.from({ length: n }, () => alfabeto[Math.floor(Math.random() * alfabeto.length)]).join('');
const B64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
const ACCESS = `${azar(36, B64)}.${azar(500, B64)}.${azar(683, B64)}`;
const REFRESH = azar(800, '0123456789abcdef');

function respuesta(estado, cuerpo) {
  return new Response(JSON.stringify(cuerpo), { status: estado, headers: { 'Content-Type': 'application/json' } });
}

function fetchSimulado(...respuestas) {
  const llamadas = [];
  const f = async (url, opciones) => {
    llamadas.push({ url, opciones });
    const r = respuestas[Math.min(llamadas.length - 1, respuestas.length - 1)];
    if (r instanceof Error) throw r;
    return respuesta(r[0], r[1]);
  };
  f.llamadas = llamadas;
  return f;
}

const sesionDrupal = (ate) => ({
  nombre: 'Ana Pérez',
  correo: 'ana@hacienda.go.cr',
  uid: 7,
  proveedor: 'drupal',
  ate,
  secretos: { a: ACCESS, r: REFRESH },
});

test('sesión drupal: los tokens van cifrados y se recuperan al abrir', () => {
  const v = sesion.sellar(sesionDrupal(2000000000));
  assert.equal(v.split('.').length, 3);
  const abierta = sesion.abrir(v);
  assert.equal(abierta.correo, 'ana@hacienda.go.cr');
  assert.equal(abierta.secretos.a, ACCESS);
  assert.equal(abierta.secretos.r, REFRESH);
  // Lo legible de la cookie no contiene los tokens.
  const [datos, cifrado] = v.split('.');
  const visible = Buffer.from(datos, 'base64url').toString('utf8');
  assert.ok(!visible.includes(ACCESS.slice(0, 40)) && !visible.includes('secretos'));
  assert.ok(!Buffer.from(cifrado, 'base64url').toString('latin1').includes(REFRESH.slice(0, 40)));
  assert.ok(sesionValidaParaModo(abierta, 'drupal'));
  assert.ok(!sesionValidaParaModo(abierta, 'oidc'));
});

test('sesión drupal: cabe en una cookie con tokens de tamaño real', () => {
  const v = sesion.sellar(sesionDrupal(2000000000));
  assert.ok(sesion.cabeEnCookie(v), `la cookie mide ${v.length} caracteres`);
  assert.ok(!sesion.cabeEnCookie('x'.repeat(4000)));
});

test('sesión drupal: cifrado alterado, cambiado de cookie o con otro secreto no se acepta', () => {
  const v = sesion.sellar(sesionDrupal(2000000000));
  const [datos, cifrado, firma] = v.split('.');
  const otroCifrado = `${cifrado[0] === 'A' ? 'B' : 'A'}${cifrado.slice(1)}`;
  assert.equal(sesion.abrir(`${datos}.${otroCifrado}.${firma}`), null);
  // El cifrado de otra sesión no sirve con estos datos (firma y dato adicional autenticado).
  const [, cifradoAjeno] = sesion.sellar({ correo: 'intruso@x.com', secretos: { a: 'x', r: 'y' } }).split('.');
  assert.equal(sesion.abrir(`${datos}.${cifradoAjeno}.${firma}`), null);
  assert.equal(sesion.abrir(`${datos}.${firma}`), null);
  const antes = process.env.SESION_SECRETO;
  process.env.SESION_SECRETO = 'otro-secreto-distinto-con-mas-de-32-caracteres';
  try {
    assert.equal(sesion.abrir(v), null);
  } finally {
    process.env.SESION_SECRETO = antes;
  }
  assert.equal(sesion.abrir(v).correo, 'ana@hacienda.go.cr');
});

test('resellar conserva el vencimiento original de la sesión', () => {
  const ahora = Date.now();
  const original = sesion.abrir(sesion.sellar(sesionDrupal(1), sesion.DURACION_SESION_S, ahora - 3600 * 1000), ahora);
  const nueva = sesion.abrir(sesion.resellar(original, { ate: 99, secretos: { a: 'nuevo', r: 'otro' } }, ahora), ahora);
  assert.equal(nueva.exp, original.exp);
  assert.equal(nueva.ate, 99);
  assert.deepEqual(nueva.secretos, { a: 'nuevo', r: 'otro' });
  assert.equal(sesion.segundosRestantes(original, ahora), original.exp - Math.floor(ahora / 1000));
});

test('reemplazarCookie cambia solo la cookie de sesión de la cabecera', () => {
  assert.equal(sesion.reemplazarCookie('a=1; portal_sesion=viejo; b=2', 'portal_sesion', 'nuevo'), 'a=1; b=2; portal_sesion=nuevo');
  assert.equal(sesion.reemplazarCookie('', 'portal_sesion', 'n'), 'portal_sesion=n');
  assert.equal(sesion.reemplazarCookie(null, 'portal_sesion', 'n'), 'portal_sesion=n');
});

test('PKCE S256 coincide con el ejemplo del RFC 7636', () => {
  assert.equal(oauth.desafioPkce('dBjftJeZ4CVP-mB92K27uhbUJU1p1r_wW1gFWFOEjXk'), 'E9Melhoa2OwvFrEMTJguCHaoeK1t8URWbuGJSstw-cM');
  const { verificador, desafio, estado } = oauth.nuevoPkce();
  assert.match(verificador, /^[\w-]{43}$/);
  assert.equal(desafio, oauth.desafioPkce(verificador));
  assert.notEqual(estado, oauth.nuevoPkce().estado);
});

test('URL de autorización en el dominio público del portal', () => {
  const url = new URL(oauth.urlAutorizacion('https://portal.ejemplo.cr', { estado: 'st', desafio: 'ch' }));
  assert.equal(url.origin + url.pathname, 'https://portal.ejemplo.cr/oauth/authorize');
  assert.deepEqual(Object.fromEntries(url.searchParams), {
    response_type: 'code',
    client_id: 'portal-editores',
    redirect_uri: 'https://portal.ejemplo.cr/auth/callback',
    scope: 'editorial',
    state: 'st',
    code_challenge: 'ch',
    code_challenge_method: 'S256',
  });
});

test('decisión de renovar: menos de 60 s para vencer', () => {
  const ahora = 1_000_000_000_000;
  const s = Math.floor(ahora / 1000);
  assert.equal(oauth.debeRenovar({ ate: s + 900 }, ahora), false);
  assert.equal(oauth.debeRenovar({ ate: s + 61 }, ahora), false);
  assert.equal(oauth.debeRenovar({ ate: s + 59 }, ahora), true);
  assert.equal(oauth.debeRenovar({ ate: s - 10 }, ahora), true);
  assert.equal(oauth.debeRenovar({}, ahora), true);
  assert.equal(oauth.accesoVigente({ ate: s + 30 }, ahora), true);
  assert.equal(oauth.accesoVigente({ ate: s }, ahora), false);
});

test('canje del código: POST al endpoint interno con PKCE y secreto del cliente', async () => {
  const f = fetchSimulado([200, { access_token: 'AT', refresh_token: 'RT', expires_in: 900, token_type: 'Bearer' }]);
  const ahora = 1_700_000_000_000;
  const t = await oauth.canjearCodigo({ code: 'c1', verificador: 'v1', redirectUri: 'https://p/auth/callback' }, { fetch: f, ahora });
  assert.deepEqual(t, { a: 'AT', r: 'RT', ate: 1_700_000_900 });
  const { url, opciones } = f.llamadas[0];
  assert.equal(url, 'http://drupal.interno:8081/oauth/token');
  assert.equal(opciones.method, 'POST');
  assert.equal(opciones.cache, 'no-store');
  assert.equal(opciones.headers['Content-Type'], 'application/x-www-form-urlencoded');
  assert.deepEqual(Object.fromEntries(new URLSearchParams(opciones.body)), {
    grant_type: 'authorization_code',
    code: 'c1',
    redirect_uri: 'https://p/auth/callback',
    code_verifier: 'v1',
    client_id: 'portal-editores',
    client_secret: 'secreto-cliente',
  });
});

test('canje del código: errores de Drupal con mensajes amigables', async () => {
  await assert.rejects(
    oauth.canjearCodigo({ code: 'x', verificador: 'v', redirectUri: 'r' }, { fetch: fetchSimulado([400, { error: 'invalid_grant', error_description: 'expirado' }]) }),
    (e) => e instanceof oauth.ErrorOAuth && e.codigo === 'invalid_grant' && /venció o ya se usó/.test(e.mensajePublico),
  );
  await assert.rejects(
    oauth.canjearCodigo({ code: 'x', verificador: 'v', redirectUri: 'r' }, { fetch: fetchSimulado([401, { error: 'invalid_client' }]) }),
    (e) => e.codigo === 'invalid_client' && /no está autorizado/.test(e.mensajePublico),
  );
  await assert.rejects(
    oauth.canjearCodigo({ code: 'x', verificador: 'v', redirectUri: 'r' }, { fetch: fetchSimulado([200, { refresh_token: 'RT' }]) }),
    (e) => e.codigo === 'sin_access_token',
  );
  await assert.rejects(
    oauth.canjearCodigo({ code: 'x', verificador: 'v', redirectUri: 'r' }, { fetch: fetchSimulado(new Error('ECONNREFUSED')) }),
    (e) => e.codigo === 'sin_conexion' && e.mensajePublico === 'Drupal no responde',
  );
  assert.match(oauth.mensajeErrorRetorno('access_denied'), /canceló/);
  assert.match(oauth.mensajeErrorRetorno('otro'), /rechazó/);
});

test('renovación: refresh_token con scope editorial; simultáneas comparten una sola llamada', async () => {
  const f = fetchSimulado([200, { access_token: 'AT2', refresh_token: 'RT2', expires_in: 900 }]);
  const [x, y] = await Promise.all([oauth.renovarTokens('RT-unico-1', { fetch: f }), oauth.renovarTokens('RT-unico-1', { fetch: f })]);
  assert.equal(f.llamadas.length, 1);
  assert.equal(x.a, 'AT2');
  assert.equal(y.r, 'RT2');
  assert.deepEqual(Object.fromEntries(new URLSearchParams(f.llamadas[0].opciones.body)), {
    grant_type: 'refresh_token',
    refresh_token: 'RT-unico-1',
    scope: 'editorial',
    client_id: 'portal-editores',
    client_secret: 'secreto-cliente',
  });
  // Sin refresh_token en la respuesta se conserva el anterior.
  const g = fetchSimulado([200, { access_token: 'AT3', expires_in: 900 }]);
  assert.equal((await oauth.renovarTokens('RT-unico-2', { fetch: g })).r, 'RT-unico-2');
  // Un fallo no queda guardado: el siguiente intento vuelve a llamar.
  const h = fetchSimulado([400, { error: 'invalid_grant' }], [200, { access_token: 'AT4', refresh_token: 'RT4' }]);
  await assert.rejects(oauth.renovarTokens('RT-unico-3', { fetch: h }));
  assert.equal((await oauth.renovarTokens('RT-unico-3', { fetch: h })).a, 'AT4');
});

test('API editorial: Bearer del editor en modo drupal; 401 es sesión vencida', async () => {
  const original = globalThis.fetch;
  const antes = process.env.EDITOR_AUTH_MODO;
  process.env.EDITOR_AUTH_MODO = 'drupal';
  try {
    globalThis.fetch = fetchSimulado([200, { uid: 7, nombre: 'Ana', correo: 'ana@hacienda.go.cr', roles: ['editor'] }]);
    const yo = await editorial.quienSoy({ token: 'AT' });
    assert.equal(yo.correo, 'ana@hacienda.go.cr');
    const { url, opciones } = globalThis.fetch.llamadas[0];
    assert.equal(url, 'http://drupal.interno:8081/api/editorial/yo?_format=json');
    assert.equal(opciones.headers.Authorization, 'Bearer AT');
    assert.equal(opciones.cache, 'no-store');

    globalThis.fetch = fetchSimulado([401, { message: 'token vencido' }]);
    await assert.rejects(editorial.pendientes({ token: 'AT' }), (e) => e.sesionVencida === true && e.estado === 401);
    globalThis.fetch = fetchSimulado([403, { message: 'sin rol' }]);
    await assert.rejects(editorial.quienSoy({ token: 'AT' }), (e) => e.estado === 403 && !e.sesionVencida);
    // Sin token en modo drupal: no se llama a Drupal con la cuenta de servicio.
    assert.throws(() => editorial.autorizacion({}), (e) => e.sesionVencida === true);
  } finally {
    globalThis.fetch = original;
    if (antes === undefined) delete process.env.EDITOR_AUTH_MODO;
    else process.env.EDITOR_AUTH_MODO = antes;
  }
});

test('API editorial: los otros modos siguen con la cuenta de servicio', () => {
  const antes = process.env.DRUPAL_WRITE_TOKEN;
  process.env.DRUPAL_WRITE_TOKEN = 'clave';
  try {
    const esperado = `Basic ${Buffer.from('portal.editor:clave').toString('base64')}`;
    assert.equal(editorial.autorizacion(undefined, 'desarrollo'), esperado);
    assert.equal(editorial.autorizacion({ token: 'ignorado' }, 'oidc'), esperado);
  } finally {
    if (antes === undefined) delete process.env.DRUPAL_WRITE_TOKEN;
    else process.env.DRUPAL_WRITE_TOKEN = antes;
  }
});

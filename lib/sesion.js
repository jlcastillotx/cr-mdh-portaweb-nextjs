// Sesión del portal de editores: cookie firmada (HMAC-SHA256) con los datos del usuario autenticado.
// SESION_SECRETO llega de Secrets Manager. Sin base de datos de sesiones: cada tarea valida la firma.
//
// Formato: `datos.firma` o, si el objeto trae `secretos` (tokens de Drupal en el modo drupal, verificador PKCE),
// `datos.cifrado.firma`. `datos` es JSON en base64url (legible, solo datos no sensibles); `cifrado` es
// iv|etiqueta|texto cifrado con AES-256-GCM (llave derivada de SESION_SECRETO con HKDF) sobre `secretos`
// comprimido. La firma cubre `datos` y `cifrado`, y `datos` va además como dato adicional autenticado del cifrado.
import { createCipheriv, createDecipheriv, createHmac, hkdfSync, randomBytes, timingSafeEqual } from 'node:crypto';
import { deflateRawSync, inflateRawSync } from 'node:zlib';

export const COOKIE_SESION = 'portal_sesion';
export const COOKIE_LOGIN = 'portal_login';
export const DURACION_SESION_S = 8 * 60 * 60;
// Los navegadores descartan sin aviso una cookie de más de 4096 bytes (nombre + valor): se deja margen.
export const LIMITE_COOKIE = 3900;

const ETIQUETA_LLAVE = 'portal_sesion/cifrado-v1';

function secreto() {
  const s = process.env.SESION_SECRETO || '';
  if (s.length < 32) throw new Error('SESION_SECRETO no está definido o es muy corto');
  return s;
}

function firma(datos) {
  return createHmac('sha256', secreto()).update(datos).digest('base64url');
}

let llaveCache = { secreto: null, llave: null };
function llaveCifrado() {
  const s = secreto();
  if (llaveCache.secreto !== s) {
    llaveCache = { secreto: s, llave: Buffer.from(hkdfSync('sha256', s, Buffer.alloc(0), ETIQUETA_LLAVE, 32)) };
  }
  return llaveCache.llave;
}

function cifrar(objeto, datos) {
  const iv = randomBytes(12);
  const c = createCipheriv('aes-256-gcm', llaveCifrado(), iv);
  c.setAAD(Buffer.from(datos));
  const texto = Buffer.concat([c.update(deflateRawSync(Buffer.from(JSON.stringify(objeto)))), c.final()]);
  return Buffer.concat([iv, c.getAuthTag(), texto]).toString('base64url');
}

function descifrar(cifrado, datos) {
  const b = Buffer.from(cifrado, 'base64url');
  if (b.length < 29) throw new Error('cifrado incompleto');
  const d = createDecipheriv('aes-256-gcm', llaveCifrado(), b.subarray(0, 12));
  d.setAAD(Buffer.from(datos));
  d.setAuthTag(b.subarray(12, 28));
  const plano = Buffer.concat([d.update(b.subarray(28)), d.final()]);
  return JSON.parse(inflateRawSync(plano).toString('utf8'));
}

/** Serializa y firma un objeto con vencimiento. `secretos`, si viene, va cifrado. */
export function sellar(objeto, duracionS = DURACION_SESION_S, ahora = Date.now()) {
  const { secretos, ...visible } = objeto;
  const datos = Buffer.from(JSON.stringify({ ...visible, exp: Math.floor(ahora / 1000) + duracionS })).toString('base64url');
  const cuerpo = secretos === undefined ? datos : `${datos}.${cifrar(secretos, datos)}`;
  return `${cuerpo}.${firma(cuerpo)}`;
}

/** Verifica firma y vencimiento (y descifra `secretos`); devuelve el objeto o null. */
export function abrir(valor, ahora = Date.now()) {
  if (!valor || typeof valor !== 'string') return null;
  const partes = valor.split('.');
  if (partes.length !== 2 && partes.length !== 3) return null;
  const recibida = partes.pop();
  const cuerpo = partes.join('.');
  const a = Buffer.from(recibida ?? '');
  const b = Buffer.from(firma(cuerpo));
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null;
  try {
    const objeto = JSON.parse(Buffer.from(partes[0], 'base64url').toString('utf8'));
    if (!objeto.exp || objeto.exp * 1000 <= ahora) return null;
    if (partes.length === 2) objeto.secretos = descifrar(partes[1], partes[0]);
    return objeto;
  } catch {
    return null;
  }
}

/** Vuelve a sellar una sesión abierta con cambios, sin alargar su vencimiento original. */
export function resellar(sesion, cambios = {}, ahora = Date.now()) {
  const { exp, ...resto } = sesion;
  return sellar({ ...resto, ...cambios }, segundosRestantes(sesion, ahora), ahora);
}

/** Segundos que le quedan a una sesión abierta (mínimo 0). */
export function segundosRestantes(sesion, ahora = Date.now()) {
  return Math.max(0, Math.floor(Number(sesion?.exp ?? 0)) - Math.floor(ahora / 1000));
}

/** True si el valor sellado cabe en una cookie sin que el navegador lo descarte. */
export function cabeEnCookie(valor, nombre = COOKIE_SESION) {
  return nombre.length + 1 + valor.length <= LIMITE_COOKIE;
}

/** Cabecera Cookie con el valor de una cookie reemplazado (o agregado), para la petición que sigue al guardián. */
export function reemplazarCookie(cabecera, nombre, valor) {
  const otras = String(cabecera || '')
    .split(';')
    .map((c) => c.trim())
    .filter((c) => c && c.split('=')[0].trim() !== nombre);
  return [...otras, `${nombre}=${valor}`].join('; ');
}

/** Opciones de la cookie: Secure cuando el visitante llegó por HTTPS (CloudFront/Akamai). */
export function opcionesCookie(esHttps, duracionS = DURACION_SESION_S) {
  return { httpOnly: true, sameSite: 'lax', secure: esHttps, path: '/', maxAge: duracionS };
}

/** Origen público de la petición (detrás de ALB/CDN). EDITOR_URL_PUBLICA lo fija si hace falta. */
export function origenPublico(headers) {
  if (process.env.EDITOR_URL_PUBLICA) return process.env.EDITOR_URL_PUBLICA.replace(/\/+$/, '');
  const proto = (headers.get('x-forwarded-proto') || 'http').split(',')[0].trim();
  const host = headers.get('x-forwarded-host') || headers.get('host');
  return `${proto}://${host}`;
}

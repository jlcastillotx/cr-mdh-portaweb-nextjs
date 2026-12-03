// Sesión del portal de editores: cookie firmada (HMAC-SHA256) con los datos del usuario autenticado.
// SESION_SECRETO llega de Secrets Manager. Sin base de datos de sesiones: cada tarea valida la firma.
import { createHmac, timingSafeEqual } from 'node:crypto';

export const COOKIE_SESION = 'portal_sesion';
export const COOKIE_LOGIN = 'portal_login';
export const DURACION_SESION_S = 8 * 60 * 60;

function secreto() {
  const s = process.env.SESION_SECRETO || '';
  if (s.length < 32) throw new Error('SESION_SECRETO no está definido o es muy corto');
  return s;
}

function firma(datos) {
  return createHmac('sha256', secreto()).update(datos).digest('base64url');
}

/** Serializa y firma un objeto con vencimiento. */
export function sellar(objeto, duracionS = DURACION_SESION_S, ahora = Date.now()) {
  const datos = Buffer.from(JSON.stringify({ ...objeto, exp: Math.floor(ahora / 1000) + duracionS })).toString('base64url');
  return `${datos}.${firma(datos)}`;
}

/** Verifica firma y vencimiento; devuelve el objeto o null. */
export function abrir(valor, ahora = Date.now()) {
  if (!valor || typeof valor !== 'string' || !valor.includes('.')) return null;
  const [datos, recibida] = valor.split('.');
  const esperada = firma(datos);
  const a = Buffer.from(recibida ?? '');
  const b = Buffer.from(esperada);
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null;
  try {
    const objeto = JSON.parse(Buffer.from(datos, 'base64url').toString('utf8'));
    return objeto.exp && objeto.exp * 1000 > ahora ? objeto : null;
  } catch {
    return null;
  }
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

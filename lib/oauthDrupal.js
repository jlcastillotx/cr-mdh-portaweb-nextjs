// Modo `drupal` del portal de editores: el portal no habla con Entra ID. Se autentica contra Drupal (módulo
// simple_oauth) con OAuth 2.0, código de autorización + PKCE (S256), y Drupal hace a su vez el login con Entra ID.
// Con el token del propio editor el portal llama a la API editorial (cada cambio queda con su usuario de Drupal).
//
//  - Autorización (navegador): ${origen público}/oauth/authorize. El ALB envía esa ruta a Drupal.
//  - Token (servidor a servidor): ${DRUPAL_BASE_URL}/oauth/token. El access token dura 15 min; el refresh token
//    8 h y rota en cada uso. La renovación la hace el guardián (proxy.js), que es quien puede reescribir la cookie.
import { createHash, randomBytes } from 'node:crypto';
import { baseDrupal } from './drupal.js';

export const SCOPE_EDITORIAL = 'editorial';
// Se renueva el access token cuando le quedan menos de estos segundos.
export const MARGEN_RENOVACION_S = 60;
const TIEMPO_MAXIMO_MS = 10000;
// Una renovación ya hecha se reutiliza este tiempo para las peticiones simultáneas que traen el mismo refresh
// token (el refresh token rota: un segundo uso del anterior falla).
const REUSO_RENOVACION_MS = 30000;

/** Error del flujo OAuth con un mensaje apto para mostrar en /login. */
export class ErrorOAuth extends Error {
  constructor(mensajePublico, { codigo = 'error', estado = 0, detalle = '' } = {}) {
    super(detalle ? `${mensajePublico} (${detalle})` : mensajePublico);
    this.name = 'ErrorOAuth';
    this.mensajePublico = mensajePublico;
    this.codigo = codigo;
    this.estado = estado;
  }
}

export function clienteOauth() {
  return { id: process.env.DRUPAL_OAUTH_CLIENT_ID || '', secreto: process.env.DRUPAL_OAUTH_CLIENT_SECRET || '' };
}

export function drupalOauthConfigurado() {
  const c = clienteOauth();
  return Boolean(c.id && c.secreto && baseDrupal());
}

/** Desafío PKCE S256 (RFC 7636): base64url(sha256(verificador)). */
export function desafioPkce(verificador) {
  return createHash('sha256').update(verificador).digest('base64url');
}

/** Verificador PKCE, su desafío y el `state`, aleatorios. */
export function nuevoPkce() {
  const verificador = randomBytes(32).toString('base64url');
  return { verificador, desafio: desafioPkce(verificador), estado: randomBytes(16).toString('base64url') };
}

/** URL de autorización de Drupal (en el mismo dominio público del portal). */
export function urlAutorizacion(origen, { estado, desafio, redirectUri = `${origen}/auth/callback`, clienteId = clienteOauth().id }) {
  const url = new URL('/oauth/authorize', origen);
  url.search = new URLSearchParams({
    response_type: 'code',
    client_id: clienteId,
    redirect_uri: redirectUri,
    scope: SCOPE_EDITORIAL,
    state: estado,
    code_challenge: desafio,
    code_challenge_method: 'S256',
  }).toString();
  return url.href;
}

const ERRORES_RETORNO = {
  access_denied: 'se canceló el inicio de sesión o Drupal negó el acceso',
  invalid_scope: 'el portal pidió un permiso que Drupal no reconoce (scope editorial)',
  unauthorized_client: 'el portal no está autorizado en Drupal (cliente OAuth)',
  invalid_client: 'el portal no está autorizado en Drupal (cliente OAuth)',
  server_error: 'Drupal tuvo un error al iniciar la sesión',
  temporarily_unavailable: 'Drupal no está disponible en este momento',
};

/** Mensaje para /login cuando Drupal vuelve con `error` en lugar de `code`. */
export function mensajeErrorRetorno(codigo) {
  return ERRORES_RETORNO[codigo] || 'Drupal rechazó la solicitud de inicio de sesión';
}

/** Respuesta del endpoint de token -> { a, r, ate } (access, refresh, vencimiento del access en segundos epoch). */
export function aTokens(json, ahora = Date.now(), refreshAnterior = '') {
  const a = json?.access_token;
  const r = json?.refresh_token || refreshAnterior;
  if (typeof a !== 'string' || !a) throw new ErrorOAuth('Drupal no entregó el acceso', { codigo: 'sin_access_token' });
  if (typeof r !== 'string' || !r) throw new ErrorOAuth('Drupal no entregó el token de renovación', { codigo: 'sin_refresh_token' });
  if (json.token_type && String(json.token_type).toLowerCase() !== 'bearer') {
    throw new ErrorOAuth('Drupal entregó un tipo de token no soportado', { codigo: 'tipo_token', detalle: json.token_type });
  }
  const vida = Number(json.expires_in);
  return { a, r, ate: Math.floor(ahora / 1000) + (Number.isFinite(vida) && vida > 0 ? vida : 300) };
}

async function pedirToken(parametros, { fetch: f = globalThis.fetch, ahora = Date.now(), refreshAnterior = '' } = {}) {
  const base = baseDrupal();
  if (!base) throw new ErrorOAuth('Drupal no está configurado', { codigo: 'sin_drupal', detalle: 'DRUPAL_BASE_URL' });
  const { id, secreto } = clienteOauth();
  if (!id || !secreto) {
    throw new ErrorOAuth('el inicio de sesión no está configurado', { codigo: 'sin_cliente', detalle: 'DRUPAL_OAUTH_CLIENT_ID/SECRET' });
  }
  let res;
  try {
    res = await f(`${base}/oauth/token`, {
      method: 'POST',
      cache: 'no-store',
      headers: { Accept: 'application/json', 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({ ...parametros, client_id: id, client_secret: secreto }).toString(),
      signal: AbortSignal.timeout(TIEMPO_MAXIMO_MS),
    });
  } catch (e) {
    throw new ErrorOAuth('Drupal no responde', { codigo: 'sin_conexion', detalle: e.message });
  }
  const json = await res.json().catch(() => ({}));
  if (!res.ok) {
    const codigo = json.error || `http_${res.status}`;
    const mensaje =
      codigo === 'invalid_grant'
        ? 'la autorización venció o ya se usó; inicie sesión de nuevo'
        : codigo === 'invalid_client'
          ? 'el portal no está autorizado en Drupal (cliente OAuth)'
          : 'Drupal no entregó el acceso';
    throw new ErrorOAuth(mensaje, { codigo, estado: res.status, detalle: json.error_description || json.message || `HTTP ${res.status}` });
  }
  return aTokens(json, ahora, refreshAnterior);
}

/** Canje del código de autorización por los tokens del editor. */
export function canjearCodigo({ code, verificador, redirectUri }, opciones) {
  return pedirToken({ grant_type: 'authorization_code', code, redirect_uri: redirectUri, code_verifier: verificador }, opciones);
}

const renovaciones = new Map();

/**
 * Renueva el access token con el refresh token. Peticiones simultáneas de la misma sesión (p. ej. precargas del
 * enrutador) comparten una sola renovación en esta tarea.
 */
export function renovarTokens(refresh, opciones = {}) {
  const clave = createHash('sha256').update(refresh).digest('base64url');
  const existente = renovaciones.get(clave);
  if (existente) return existente;
  const promesa = pedirToken({ grant_type: 'refresh_token', refresh_token: refresh, scope: SCOPE_EDITORIAL }, { ...opciones, refreshAnterior: refresh });
  renovaciones.set(clave, promesa);
  promesa.then(
    () => setTimeout(() => renovaciones.delete(clave), REUSO_RENOVACION_MS).unref?.(),
    () => renovaciones.delete(clave),
  );
  return promesa;
}

/** True si la sesión trae tokens de Drupal. */
export function esSesionDrupal(sesion) {
  return Boolean(sesion && sesion.proveedor === 'drupal' && sesion.secretos?.a && sesion.secretos?.r);
}

/** True si al access token le quedan menos de MARGEN_RENOVACION_S segundos. */
export function debeRenovar(sesion, ahora = Date.now(), margenS = MARGEN_RENOVACION_S) {
  return Number(sesion?.ate ?? 0) - ahora / 1000 < margenS;
}

/** True si el access token todavía no venció (aunque esté por vencer). */
export function accesoVigente(sesion, ahora = Date.now()) {
  return Number(sesion?.ate ?? 0) - ahora / 1000 > 5;
}

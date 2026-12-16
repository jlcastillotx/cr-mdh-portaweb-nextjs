// Utilidades del servidor para el portal de editores.
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { sesionValidaParaModo } from '../lib/identidad.js';
import { abrir, COOKIE_SESION } from '../lib/sesion.js';

export const esEditor = () => process.env.APP_ROLE === 'editor';

/** Sesión abierta y válida para el modo actual, o null (incluye los tokens descifrados en modo drupal). */
async function sesionActual() {
  if (!esEditor()) return null;
  const almacen = await cookies();
  const sesion = abrir(almacen.get(COOKIE_SESION)?.value);
  return sesionValidaParaModo(sesion) ? sesion : null;
}

/** Solo los datos visibles del usuario: los tokens nunca salen hacia los componentes. */
function aUsuario(sesion) {
  const { secretos, ...usuario } = sesion;
  return usuario;
}

/** Usuario de la sesión o null. */
export async function usuarioActual() {
  const sesion = await sesionActual();
  return sesion ? aUsuario(sesion) : null;
}

/** Usuario de la sesión; si no hay, lleva a /login. */
export async function exigirUsuario() {
  return (await exigirSesion()).usuario;
}

/**
 * Usuario y credencial para la API editorial ({ token } en modo drupal; vacío en los demás modos, que usan la
 * cuenta de servicio). Sin sesión, lleva a /login. El guardián (proxy.js) ya renovó el token si estaba por vencer.
 */
export async function exigirSesion() {
  const sesion = await sesionActual();
  if (!sesion) redirect('/login');
  return { usuario: aUsuario(sesion), acceso: sesion.secretos?.a ? { token: sesion.secretos.a } : {} };
}

/** Ruta que cierra la sesión del portal y lleva a /login con el aviso de sesión vencida. */
export const RUTA_SESION_VENCIDA = '/auth/salir?vencida=1';

/** Si Drupal rechazó el token del editor (401), cierra la sesión del portal y pide ingresar de nuevo. */
export function siSesionVencida(error) {
  if (error?.sesionVencida) redirect(RUTA_SESION_VENCIDA);
}

/** Solo rutas internas como destino de retorno (evita redirecciones abiertas). */
export function destinoSeguro(valor) {
  return typeof valor === 'string' && /^\/(?!\/)[\w\-/.?=&%#]*$/.test(valor) ? valor : '/';
}

// Utilidades del servidor para el portal de editores.
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { abrir, COOKIE_SESION } from '../lib/sesion.js';

export const esEditor = () => process.env.APP_ROLE === 'editor';

/** Usuario de la sesión o null. */
export async function usuarioActual() {
  if (!esEditor()) return null;
  const almacen = await cookies();
  return abrir(almacen.get(COOKIE_SESION)?.value);
}

/** Usuario de la sesión; si no hay, lleva a /login. */
export async function exigirUsuario() {
  const usuario = await usuarioActual();
  if (!usuario) redirect('/login');
  return usuario;
}

/** Solo rutas internas como destino de retorno (evita redirecciones abiertas). */
export function destinoSeguro(valor) {
  return typeof valor === 'string' && /^\/(?!\/)[\w\-/.?=&%#]*$/.test(valor) ? valor : '/';
}

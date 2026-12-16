// Cierre de sesión del portal. En modo drupal también se cierra la sesión de Drupal: /portal/salir (mismo dominio
// público; el ALB lo envía a Drupal) cierra la sesión allí y vuelve a /login.
// Con ?vencida=1 (Drupal rechazó el token del editor) solo se borra la cookie y se avisa en /login.
import { NextResponse } from 'next/server';
import { modoAutenticacion } from '../../../lib/identidad.js';
import { COOKIE_SESION, origenPublico } from '../../../lib/sesion.js';

export const dynamic = 'force-dynamic';

export function GET(request) {
  const origen = origenPublico(request.headers);
  const vencida = request.nextUrl.searchParams.has('vencida');
  const destino = vencida
    ? `/login?error=${encodeURIComponent('su sesión venció; inicie sesión de nuevo')}`
    : modoAutenticacion() === 'drupal'
      ? '/portal/salir'
      : '/login';
  const res = NextResponse.redirect(`${origen}${destino}`, 303);
  res.cookies.delete(COOKIE_SESION);
  return res;
}

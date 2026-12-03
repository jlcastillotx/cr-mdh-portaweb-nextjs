// Retorno del proveedor OIDC (Entra ID / Gestor de Identidad).
import { NextResponse } from 'next/server';
import { completarOidc } from '../../../lib/identidad.js';
import { abrir, COOKIE_LOGIN, COOKIE_SESION, opcionesCookie, origenPublico, sellar } from '../../../lib/sesion.js';

export const dynamic = 'force-dynamic';

export async function GET(request) {
  if (process.env.APP_ROLE !== 'editor') return new NextResponse(null, { status: 404 });
  const origen = origenPublico(request.headers);
  const pendiente = abrir(request.cookies.get(COOKIE_LOGIN)?.value);
  if (!pendiente) {
    return NextResponse.redirect(`${origen}/login?error=${encodeURIComponent('la solicitud de inicio de sesión venció')}`, 303);
  }
  try {
    const retorno = `${pendiente.redirectUri}${request.nextUrl.search}`;
    const usuario = await completarOidc(retorno, pendiente);
    const res = NextResponse.redirect(`${origen}${pendiente.volver || '/'}`, 303);
    res.cookies.set(COOKIE_SESION, sellar(usuario), opcionesCookie(origen.startsWith('https')));
    res.cookies.delete(COOKIE_LOGIN);
    return res;
  } catch (e) {
    console.error('[auth] retorno OIDC', e);
    return NextResponse.redirect(`${origen}/login?error=${encodeURIComponent('no se pudo validar la identidad')}`, 303);
  }
}

// Guardián del portal de editores: sin sesión válida, todo lleva a /login. En el sitio público no
// hace nada (la misma imagen sirve los dos; APP_ROLE decide).
// En modo drupal además renueva el access token del editor cuando está por vencer: los Server Components no pueden
// escribir cookies, así que se hace aquí (Next 16: proxy corre en el runtime de Node). La cookie nueva va en la
// respuesta y también en la petición que sigue, para que la página ya use el token renovado.
import { NextResponse } from 'next/server';
import { modoAutenticacion, sesionValidaParaModo } from './lib/identidad.js';
import { accesoVigente, debeRenovar, renovarTokens } from './lib/oauthDrupal.js';
import {
  abrir,
  cabeEnCookie,
  COOKIE_SESION,
  opcionesCookie,
  origenPublico,
  reemplazarCookie,
  resellar,
  segundosRestantes,
} from './lib/sesion.js';

const LIBRES = ['/login', '/auth/', '/api/health'];

function aLogin(request, pathname, error) {
  const destino = new URL('/login', request.url);
  if (pathname !== '/') destino.searchParams.set('volver', pathname);
  if (error) destino.searchParams.set('error', error);
  return NextResponse.redirect(destino);
}

export async function proxy(request) {
  if (process.env.APP_ROLE !== 'editor') return NextResponse.next();
  const { pathname } = request.nextUrl;
  if (LIBRES.some((p) => pathname === p || pathname.startsWith(p))) return NextResponse.next();
  const modo = modoAutenticacion();
  const sesion = abrir(request.cookies.get(COOKIE_SESION)?.value);
  if (!sesionValidaParaModo(sesion, modo)) return aLogin(request, pathname);
  if (modo !== 'drupal' || !debeRenovar(sesion)) return NextResponse.next();
  return renovar(request, pathname, sesion);
}

async function renovar(request, pathname, sesion) {
  let tokens;
  try {
    tokens = await renovarTokens(sesion.secretos.r);
  } catch (e) {
    // Otra petición simultánea (en otra tarea) pudo haber usado ya este refresh token: mientras el access token
    // siga vigente se continúa; la cookie nueva llega con esa otra respuesta.
    if (accesoVigente(sesion)) return NextResponse.next();
    console.error('[auth] renovación del token de Drupal', e.message);
    const res = aLogin(request, pathname, 'su sesión venció; inicie sesión de nuevo');
    res.cookies.delete(COOKIE_SESION);
    return res;
  }
  const valor = resellar(sesion, { ate: tokens.ate, secretos: { a: tokens.a, r: tokens.r } });
  if (!cabeEnCookie(valor)) {
    console.error('[auth] la sesión renovada no cabe en la cookie', valor.length);
    const res = aLogin(request, pathname, 'la sesión no se pudo renovar; inicie sesión de nuevo');
    res.cookies.delete(COOKIE_SESION);
    return res;
  }
  const headers = new Headers(request.headers);
  headers.set('cookie', reemplazarCookie(request.headers.get('cookie'), COOKIE_SESION, valor));
  const res = NextResponse.next({ request: { headers } });
  const https = origenPublico(request.headers).startsWith('https');
  res.cookies.set(COOKIE_SESION, valor, opcionesCookie(https, segundosRestantes(sesion)));
  return res;
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico).*)'],
};

// Guardián del portal de editores: sin sesión válida, todo lleva a /login. En los sitios público y privado no
// hace nada (la misma imagen sirve los tres; APP_ROLE decide).
import { NextResponse } from 'next/server';
import { abrir, COOKIE_SESION } from './lib/sesion.js';

const LIBRES = ['/login', '/auth/', '/api/health'];

export function proxy(request) {
  if (process.env.APP_ROLE !== 'editor') return NextResponse.next();
  const { pathname } = request.nextUrl;
  if (LIBRES.some((p) => pathname === p || pathname.startsWith(p))) return NextResponse.next();
  if (abrir(request.cookies.get(COOKIE_SESION)?.value)) return NextResponse.next();
  const destino = new URL('/login', request.url);
  if (pathname !== '/') destino.searchParams.set('volver', pathname);
  return NextResponse.redirect(destino);
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico).*)'],
};

// Inicio de sesión: GET -> proveedor OIDC; POST -> modo de desarrollo (solo si está activo).
import { NextResponse } from 'next/server';
import { destinoSeguro } from '../../_servidor.js';
import { iniciarOidc, modoAutenticacion } from '../../../lib/identidad.js';
import { COOKIE_LOGIN, COOKIE_SESION, opcionesCookie, origenPublico, sellar } from '../../../lib/sesion.js';

export const dynamic = 'force-dynamic';

const noEditor = () => process.env.APP_ROLE !== 'editor';

export async function GET(request) {
  if (noEditor() || modoAutenticacion() !== 'oidc') return new NextResponse(null, { status: 404 });
  const origen = origenPublico(request.headers);
  const volver = destinoSeguro(request.nextUrl.searchParams.get('volver'));
  try {
    const { url, pendiente } = await iniciarOidc(`${origen}/auth/callback`);
    const res = NextResponse.redirect(url);
    res.cookies.set(COOKIE_LOGIN, sellar({ ...pendiente, volver }, 600), opcionesCookie(origen.startsWith('https'), 600));
    return res;
  } catch (e) {
    console.error('[auth] inicio OIDC', e);
    return NextResponse.redirect(`${origen}/login?error=${encodeURIComponent('proveedor de identidad no disponible')}`, 303);
  }
}

export async function POST(request) {
  if (noEditor() || modoAutenticacion() !== 'desarrollo') return new NextResponse(null, { status: 404 });
  const origen = origenPublico(request.headers);
  const form = await request.formData();
  const nombre = String(form.get('nombre') || '').trim().slice(0, 80);
  const correo = String(form.get('correo') || '').trim().toLowerCase().slice(0, 120);
  if (!nombre || !/^[^\s@]+@[^\s@]+$/.test(correo)) {
    return NextResponse.redirect(`${origen}/login?error=${encodeURIComponent('nombre y correo válidos')}`, 303);
  }
  const res = NextResponse.redirect(`${origen}${destinoSeguro(String(form.get('volver') || '/'))}`, 303);
  res.cookies.set(COOKIE_SESION, sellar({ nombre, correo, proveedor: 'desarrollo' }), opcionesCookie(origen.startsWith('https')));
  return res;
}

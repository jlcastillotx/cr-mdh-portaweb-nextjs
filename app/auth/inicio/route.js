// Inicio de sesión: GET -> proveedor OIDC (modo oidc) o autorización de Drupal (modo drupal);
// POST -> modo de desarrollo (solo si está activo).
import { NextResponse } from 'next/server';
import { destinoSeguro } from '../../_servidor.js';
import { iniciarOidc, modoAutenticacion } from '../../../lib/identidad.js';
import { drupalOauthConfigurado, nuevoPkce, urlAutorizacion } from '../../../lib/oauthDrupal.js';
import { COOKIE_LOGIN, COOKIE_SESION, opcionesCookie, origenPublico, sellar } from '../../../lib/sesion.js';

export const dynamic = 'force-dynamic';

const noEditor = () => process.env.APP_ROLE !== 'editor';
const DURACION_LOGIN_S = 600;

export async function GET(request) {
  const modo = modoAutenticacion();
  if (noEditor() || (modo !== 'oidc' && modo !== 'drupal')) return new NextResponse(null, { status: 404 });
  const origen = origenPublico(request.headers);
  const volver = destinoSeguro(request.nextUrl.searchParams.get('volver'));
  const https = origen.startsWith('https');
  if (modo === 'drupal') {
    if (!drupalOauthConfigurado()) {
      return NextResponse.redirect(`${origen}/login?error=${encodeURIComponent('el inicio de sesión con Drupal no está configurado')}`, 303);
    }
    const redirectUri = `${origen}/auth/callback`;
    const { verificador, desafio, estado } = nuevoPkce();
    const res = NextResponse.redirect(urlAutorizacion(origen, { estado, desafio, redirectUri }));
    // El verificador PKCE va cifrado en la cookie de login (no se expone al navegador).
    const pendiente = { modo, estado, redirectUri, volver, secretos: { v: verificador } };
    res.cookies.set(COOKIE_LOGIN, sellar(pendiente, DURACION_LOGIN_S), opcionesCookie(https, DURACION_LOGIN_S));
    return res;
  }
  try {
    const { url, pendiente } = await iniciarOidc(`${origen}/auth/callback`);
    const res = NextResponse.redirect(url);
    res.cookies.set(COOKIE_LOGIN, sellar({ ...pendiente, volver }, DURACION_LOGIN_S), opcionesCookie(https, DURACION_LOGIN_S));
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

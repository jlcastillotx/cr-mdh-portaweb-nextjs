// Retorno del inicio de sesión: proveedor OIDC (modo oidc) o Drupal (modo drupal, OAuth 2.0 de simple_oauth).
import { NextResponse } from 'next/server';
import { completarOidc, modoAutenticacion } from '../../../lib/identidad.js';
import { quienSoy } from '../../../lib/editorial.js';
import { canjearCodigo, ErrorOAuth, mensajeErrorRetorno } from '../../../lib/oauthDrupal.js';
import { abrir, cabeEnCookie, COOKIE_LOGIN, COOKIE_SESION, opcionesCookie, origenPublico, sellar } from '../../../lib/sesion.js';

export const dynamic = 'force-dynamic';

const aLogin = (origen, mensaje) => {
  const res = NextResponse.redirect(`${origen}/login?error=${encodeURIComponent(mensaje)}`, 303);
  res.cookies.delete(COOKIE_LOGIN);
  return res;
};

export async function GET(request) {
  if (process.env.APP_ROLE !== 'editor') return new NextResponse(null, { status: 404 });
  const origen = origenPublico(request.headers);
  const pendiente = abrir(request.cookies.get(COOKIE_LOGIN)?.value);
  if (!pendiente) return aLogin(origen, 'la solicitud de inicio de sesión venció');
  if (modoAutenticacion() === 'drupal') return retornoDrupal(request, origen, pendiente);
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

async function retornoDrupal(request, origen, pendiente) {
  const p = request.nextUrl.searchParams;
  if (p.get('error')) {
    console.error('[auth] Drupal devolvió error', p.get('error'), p.get('error_description') || '');
    return aLogin(origen, mensajeErrorRetorno(p.get('error')));
  }
  if (pendiente.modo !== 'drupal' || !pendiente.secretos?.v || !p.get('state') || p.get('state') !== pendiente.estado) {
    return aLogin(origen, 'la solicitud de inicio de sesión no coincide; intente de nuevo');
  }
  if (!p.get('code')) return aLogin(origen, 'Drupal no devolvió el código de autorización');

  let tokens;
  let yo;
  try {
    tokens = await canjearCodigo({ code: p.get('code'), verificador: pendiente.secretos.v, redirectUri: pendiente.redirectUri });
    yo = await quienSoy({ token: tokens.a });
  } catch (e) {
    console.error('[auth] retorno Drupal', e.message);
    if (e instanceof ErrorOAuth) return aLogin(origen, e.mensajePublico);
    if (e.estado === 403) return aLogin(origen, 'su cuenta no tiene permiso de editor en el portal; solicite el rol de editor en Drupal');
    return aLogin(origen, 'no se pudo validar la identidad con Drupal');
  }

  const correo = String(yo?.correo || '').trim().toLowerCase();
  if (!correo) return aLogin(origen, 'Drupal no devolvió el correo del usuario');
  const sesion = {
    nombre: String(yo.nombre || correo).slice(0, 120),
    correo: correo.slice(0, 120),
    uid: yo.uid,
    proveedor: 'drupal',
    ate: tokens.ate,
    secretos: { a: tokens.a, r: tokens.r },
  };
  const valor = sellar(sesion);
  if (!cabeEnCookie(valor)) {
    console.error('[auth] la sesión con los tokens de Drupal no cabe en la cookie', valor.length);
    return aLogin(origen, 'la sesión es demasiado grande para el navegador; avise al equipo técnico');
  }
  const res = NextResponse.redirect(`${origen}${pendiente.volver || '/'}`, 303);
  res.cookies.set(COOKIE_SESION, valor, opcionesCookie(origen.startsWith('https')));
  res.cookies.delete(COOKIE_LOGIN);
  return res;
}

import { NextResponse } from 'next/server';
import { COOKIE_SESION, origenPublico } from '../../../lib/sesion.js';

export const dynamic = 'force-dynamic';

export function GET(request) {
  const res = NextResponse.redirect(`${origenPublico(request.headers)}/login`, 303);
  res.cookies.delete(COOKIE_SESION);
  return res;
}

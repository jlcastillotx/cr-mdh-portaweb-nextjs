import { NextResponse } from 'next/server';
import {
  createDevEditorSession,
  editorSessionCookieName,
  isDevEditorAuthEnabled,
} from '@/lib/editor-auth';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

function isSameOrigin(request: Request): boolean {
  const origin = request.headers.get('origin');
  if (!origin) return false;
  try {
    return new URL(origin).origin === new URL(request.url).origin;
  } catch {
    return false;
  }
}

export async function POST(request: Request) {
  if (!isDevEditorAuthEnabled()) {
    return NextResponse.json({ error: 'Development sign-in is disabled.' }, {
      status: 404,
    });
  }
  if (!isSameOrigin(request)) {
    return NextResponse.json({ error: 'Same-origin request required.' }, {
      status: 403,
    });
  }

  let value: unknown;
  try {
    value = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid sign-in request.' }, {
      status: 400,
    });
  }
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    return NextResponse.json({ error: 'Invalid sign-in request.' }, {
      status: 400,
    });
  }
  const credentials = value as { username?: unknown; password?: unknown };

  const username = process.env.CANVAS_EDITOR_DEV_USERNAME ?? 'editor';
  const password = process.env.CANVAS_EDITOR_DEV_PASSWORD ?? 'canvas-demo';
  if (
    credentials.username !== username ||
    credentials.password !== password
  ) {
    return NextResponse.json({ error: 'Invalid username or password.' }, {
      status: 401,
    });
  }

  let session: ReturnType<typeof createDevEditorSession>;
  try {
    session = createDevEditorSession();
  } catch (error) {
    console.error('Unable to create the development editor session.', error);
    return NextResponse.json({ error: 'Editor sign-in is not configured.' }, {
      status: 503,
    });
  }

  const response = NextResponse.json({ ok: true });
  response.cookies.set(session.cookieName, session.value, {
    httpOnly: true,
    sameSite: 'lax',
    secure: false,
    path: '/',
    maxAge: session.maxAge,
  });
  return response;
}

export async function DELETE(request: Request) {
  if (!isDevEditorAuthEnabled()) {
    return NextResponse.json({ error: 'Development sign-in is disabled.' }, {
      status: 404,
    });
  }
  if (!isSameOrigin(request)) {
    return NextResponse.json({ error: 'Same-origin request required.' }, {
      status: 403,
    });
  }

  const response = NextResponse.json({ ok: true });
  response.cookies.set(editorSessionCookieName(), '', {
    httpOnly: true,
    sameSite: 'lax',
    secure: false,
    path: '/',
    maxAge: 0,
  });
  return response;
}

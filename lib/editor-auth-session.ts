import 'server-only';

import { createHmac, timingSafeEqual } from 'node:crypto';

const cookieName = 'mh-editor-session';
const sessionLifetimeSeconds = 8 * 60 * 60;

export interface EditorIdentity {
  issuer: string;
  subject: string;
}

interface EditorSession extends EditorIdentity {
  expiresAt: number;
}

export function isDevEditorAuthEnabled(): boolean {
  return (
    process.env.NODE_ENV === 'development' &&
    process.env.CANVAS_EDITOR_DEV_AUTH === 'true'
  );
}

function getSessionSecret(): string {
  const secret = process.env.AUTH_SECRET;
  if (!secret || Buffer.byteLength(secret) < 32) {
    throw new Error('AUTH_SECRET must contain at least 32 bytes.');
  }
  return secret;
}

function sign(payload: string): string {
  return createHmac('sha256', getSessionSecret())
    .update(payload)
    .digest('base64url');
}

export function createDevEditorSession(): {
  cookieName: string;
  value: string;
  maxAge: number;
} {
  if (!isDevEditorAuthEnabled()) {
    throw new Error('Development editor authentication is disabled.');
  }

  const session: EditorSession = {
    issuer:
      process.env.CANVAS_EDITOR_DEV_ISSUER ?? 'http://localhost:3000',
    subject:
      process.env.CANVAS_EDITOR_DEV_SUBJECT ?? 'local-development-editor',
    expiresAt: Math.floor(Date.now() / 1000) + sessionLifetimeSeconds,
  };
  if (!session.issuer || !session.subject) {
    throw new Error('Development editor identity values must not be empty.');
  }
  const payload = Buffer.from(JSON.stringify(session)).toString('base64url');

  return {
    cookieName,
    value: `${payload}.${sign(payload)}`,
    maxAge: sessionLifetimeSeconds,
  };
}

export function parseEditorSession(value: string | undefined): EditorIdentity | null {
  if (!value || !isDevEditorAuthEnabled()) return null;

  const [payload, signature, extra] = value.split('.');
  if (!payload || !signature || extra !== undefined) return null;

  let expectedSignature: string;
  try {
    expectedSignature = sign(payload);
  } catch {
    return null;
  }

  const actual = Buffer.from(signature);
  const expected = Buffer.from(expectedSignature);
  if (
    actual.length !== expected.length ||
    !timingSafeEqual(actual, expected)
  ) {
    return null;
  }

  try {
    const session = JSON.parse(
      Buffer.from(payload, 'base64url').toString('utf8'),
    ) as Partial<EditorSession>;
    if (
      typeof session.issuer !== 'string' ||
      session.issuer.length === 0 ||
      typeof session.subject !== 'string' ||
      session.subject.length === 0 ||
      typeof session.expiresAt !== 'number' ||
      session.expiresAt <= Math.floor(Date.now() / 1000)
    ) {
      return null;
    }

    return { issuer: session.issuer, subject: session.subject };
  } catch {
    return null;
  }
}

export function editorSessionCookieName(): string {
  return cookieName;
}

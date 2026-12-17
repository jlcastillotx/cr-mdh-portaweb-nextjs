import 'server-only';

import { createHash, createHmac, randomUUID } from 'node:crypto';
import type { EditorIdentity } from '@/lib/editor-auth';

export class CanvasBridgeConfigurationError extends Error {}

function base64UrlJson(value: unknown): string {
  return Buffer.from(JSON.stringify(value)).toString('base64url');
}

function getBridgeConfig() {
  const keyId = process.env.NEXTJS_CANVAS_BRIDGE_KEY_ID;
  const audience = process.env.NEXTJS_CANVAS_BRIDGE_AUDIENCE;
  const siteUrl = process.env.CANVAS_SITE_URL;
  const keysJson = process.env.NEXTJS_CANVAS_BRIDGE_KEYS;

  if (!keyId || !audience || !siteUrl || !keysJson) {
    throw new CanvasBridgeConfigurationError(
      'Canvas bridge server configuration is incomplete.',
    );
  }

  let site: URL;
  let keys: Record<string, unknown>;
  try {
    site = new URL(siteUrl);
    const parsedKeys: unknown = JSON.parse(keysJson);
    if (
      typeof parsedKeys !== 'object' ||
      parsedKeys === null ||
      Array.isArray(parsedKeys)
    ) {
      throw new Error('Bridge keys must be an object.');
    }
    keys = parsedKeys as Record<string, unknown>;
  } catch {
    throw new CanvasBridgeConfigurationError(
      'Canvas bridge server configuration is invalid.',
    );
  }

  if (
    !['http:', 'https:'].includes(site.protocol) ||
    site.username !== '' ||
    site.password !== ''
  ) {
    throw new CanvasBridgeConfigurationError(
      'CANVAS_SITE_URL must be an HTTP(S) URL without credentials.',
    );
  }

  const key = keys[keyId];
  if (typeof key !== 'string' || Buffer.byteLength(key) < 32) {
    throw new CanvasBridgeConfigurationError(
      'The configured Canvas bridge signing key is missing or too short.',
    );
  }

  return { audience, key, keyId, site };
}

function createAssertion(
  identity: EditorIdentity,
  method: 'GET' | 'PATCH' | 'POST',
  path: string,
  body: string,
): { assertion: string; url: URL } {
  const { audience, key, keyId, site } = getBridgeConfig();
  const issuedAt = Math.floor(Date.now() / 1000);
  const header = base64UrlJson({ alg: 'HS256', kid: keyId, typ: 'JWT' });
  const claims = base64UrlJson({
    iss: identity.issuer,
    sub: identity.subject,
    aud: audience,
    iat: issuedAt,
    exp: issuedAt + 60,
    jti: randomUUID(),
    method,
    path,
    body_sha256: createHash('sha256').update(body).digest('hex'),
  });
  const signingInput = `${header}.${claims}`;
  const signature = createHmac('sha256', key)
    .update(signingInput)
    .digest('base64url');
  const url = new URL(path, site);

  return { assertion: `${signingInput}.${signature}`, url };
}

export function createCanvasBridgeAssertion(
  identity: EditorIdentity,
  method: 'GET' | 'PATCH' | 'POST',
  path: string,
  body: string,
): string {
  return createAssertion(identity, method, path, body).assertion;
}

export async function requestCanvasBridge(
  identity: EditorIdentity,
  method: 'GET' | 'PATCH' | 'POST',
  path: string,
  body = '',
): Promise<Response> {
  const { assertion, url } = createAssertion(identity, method, path, body);
  return fetch(url, {
    method,
    cache: 'no-store',
    headers: {
      Accept: 'application/json',
      'X-Canvas-Bridge-Assertion': assertion,
      ...(method !== 'GET' ? { 'Content-Type': 'application/json' } : {}),
    },
    ...(method !== 'GET' ? { body } : {}),
  });
}

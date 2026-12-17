import { NextResponse } from 'next/server';
import { CanvasBridgeConfigurationError, requestCanvasBridge } from '@/lib/auth/canvas-bridge';
import { getAuthenticatedEditorIdentity } from '@/lib/auth/editor-identity';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

interface RouteContext {
  params: Promise<{ pageID: string }>;
}

function isSameOrigin(request: Request): boolean {
  const origin = request.headers.get('origin');
  if (!origin) return false;
  try {
    return new URL(origin).origin === new URL(request.url).origin;
  } catch {
    return false;
  }
}

async function forward(
  request: Request,
  method: 'GET' | 'PATCH',
  pageID: string,
) {
  if (!/^\d+$/.test(pageID)) {
    return NextResponse.json({ error: 'Canvas page ID must be numeric.' }, {
      status: 400,
    });
  }

  const identity = await getAuthenticatedEditorIdentity();
  if (!identity) {
    return NextResponse.json({ error: 'Editor authentication required.' }, {
      status: 401,
    });
  }
  if (method === 'PATCH' && !isSameOrigin(request)) {
    return NextResponse.json({ error: 'Same-origin request required.' }, {
      status: 403,
    });
  }

  let body = '';
  if (method === 'PATCH') {
    let value: unknown;
    try {
      value = await request.json();
    } catch {
      return NextResponse.json({ error: 'Request body must be valid JSON.' }, {
        status: 400,
      });
    }
    if (typeof value !== 'object' || value === null || Array.isArray(value)) {
      return NextResponse.json({ error: 'Request body must be a JSON object.' }, {
        status: 400,
      });
    }
    const payload = value as Record<string, unknown>;
    const allowedKeys = new Set(['action', 'baseRevisionId', 'components']);
    if (
      Object.keys(payload).some((key) => !allowedKeys.has(key)) ||
      payload.action !== 'save_draft' ||
      typeof payload.baseRevisionId !== 'number' ||
      !Number.isInteger(payload.baseRevisionId) ||
      payload.baseRevisionId < 1 ||
      !Array.isArray(payload.components)
    ) {
      return NextResponse.json({ error: 'Invalid draft save request.' }, {
        status: 400,
      });
    }
    body = JSON.stringify(payload);
  }

  try {
    const path = `/api/canvas-bridge/pages/${pageID}`;
    const upstream = await requestCanvasBridge(identity, method, path, body);
    const responseText = await upstream.text();
    let responseBody: unknown;
    try {
      responseBody = JSON.parse(responseText);
    } catch {
      console.error('Drupal Canvas bridge returned non-JSON data.', {
        status: upstream.status,
      });
      return NextResponse.json(
        { error: 'Drupal returned an invalid Canvas bridge response.' },
        { status: 502 },
      );
    }
    return NextResponse.json(responseBody, {
      status: upstream.status,
      headers: { 'Cache-Control': 'no-store' },
    });
  } catch (error) {
    if (error instanceof CanvasBridgeConfigurationError) {
      console.error(error.message);
      return NextResponse.json({ error: error.message }, { status: 503 });
    }
    console.error('Unable to reach the Drupal Canvas bridge.', error);
    return NextResponse.json({ error: 'Unable to reach Drupal.' }, {
      status: 502,
    });
  }
}

export async function GET(request: Request, { params }: RouteContext) {
  const { pageID } = await params;
  return forward(request, 'GET', pageID);
}

export async function PATCH(request: Request, { params }: RouteContext) {
  const { pageID } = await params;
  return forward(request, 'PATCH', pageID);
}

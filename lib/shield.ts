import { NextRequest, NextResponse } from "next/server";

/**
 * Site-wide HTTP Basic Auth, similar to the Drupal Shield module.
 *
 * Enabled only when both SHIELD_USER and SHIELD_PASS are set.
 * Optional:
 *   SHIELD_REALM         Prompt text (default "Protected").
 *   SHIELD_ALLOWED_IPS   Comma-separated IPs that skip the prompt.
 *   SHIELD_BYPASS_PATHS  Comma-separated path prefixes that skip the prompt
 *                        (e.g. "/healthz,/webhooks").
 */

function list(value: string | undefined): string[] {
  return (value ?? "")
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
}

// Constant-time string comparison (timingSafeEqual is unavailable in the Edge runtime).
function safeEqual(a: string, b: string): boolean {
  const enc = new TextEncoder();
  const x = enc.encode(a);
  const y = enc.encode(b);
  let diff = x.length ^ y.length;
  const len = Math.max(x.length, y.length);
  for (let i = 0; i < len; i++) {
    diff |= (x[i] ?? 0) ^ (y[i] ?? 0);
  }
  return diff === 0;
}

function clientIp(req: NextRequest): string | undefined {
  return req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || undefined;
}

function parseBasic(header: string | null): { user: string; pass: string } | null {
  if (!header?.toLowerCase().startsWith("basic ")) return null;
  try {
    const decoded = atob(header.slice(6).trim());
    const idx = decoded.indexOf(":");
    if (idx < 0) return null;
    return { user: decoded.slice(0, idx), pass: decoded.slice(idx + 1) };
  } catch {
    return null;
  }
}

/**
 * Returns a 401 response when the request must authenticate, or null when
 * the request may continue.
 */
export function shield(req: NextRequest): NextResponse | null {
  const user = process.env.SHIELD_USER;
  const pass = process.env.SHIELD_PASS;
  console.log("Shield credentials:", { user, pass }); // Debugging: log shield credentials  
  if (!user || !pass) return null;

  const { pathname } = req.nextUrl;
  const bypassPaths = list(process.env.SHIELD_BYPASS_PATHS);
  if (bypassPaths.some((p) => pathname === p || pathname.startsWith(`${p.replace(/\/$/, "")}/`))) {
    return null;
  }

  const ip = clientIp(req);
  if (ip && list(process.env.SHIELD_ALLOWED_IPS).includes(ip)) return null;

  const creds = parseBasic(req.headers.get("authorization"));
  if (creds) {
    // Evaluate both so timing doesn't reveal which one was wrong.
    const userOk = safeEqual(creds.user, user);
    const passOk = safeEqual(creds.pass, pass);
    if (userOk && passOk) return null;
  }

  const realm = (process.env.SHIELD_REALM || "Protected").replace(/["\\\r\n]/g, "");
  return new NextResponse("Authentication required.", {
    status: 401,
    headers: {
      "WWW-Authenticate": `Basic realm="${realm}", charset="UTF-8"`,
      "Cache-Control": "no-store",
    },
  });
}

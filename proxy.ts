// proxy.ts
import { NextRequest, NextResponse } from "next/server";
import { canvasMiddleware } from "@drupal-canvas/headless-next/middleware";
import { auth } from "@/auth";
import { shield } from "@/lib/shield";

const ADMIN_PREFIXES = ["/admin", "/dashboard"]; // List only your protected routes

export default async function proxy(req: NextRequest) {
  // 0. Optional site-wide Basic Auth (see lib/shield.ts)
  // const shielded = shield(req);
  // if (shielded) return shielded;

  const { pathname } = req.nextUrl;
  const isAdminRoute = ADMIN_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)
  );

  // 1. Public pages: skip Auth.js completely and go straight to Drupal Canvas
  if (!isAdminRoute) {
    return canvasMiddleware(req);
  }

  // 2. Administrative pages: validate Drupal session & role before rendering
  const session = await auth();
  const userRoles = (session?.user as { roles?: string[] } | undefined)?.roles ?? [];
  console.log("User roles:", userRoles); // Debugging: log user roles
  const hasAdminRole = userRoles.includes("administrator"); // Adjust to your Drupal role machine name

  if (!session || (session as { error?: string }).error === "RefreshAccessTokenError") {
    const loginUrl = new URL(process.env.NEXT_PUBLIC_LOGIN_URL!, req.url);
    loginUrl.searchParams.set("callbackUrl", pathname);
    return NextResponse.redirect(loginUrl);
  }

  // Logged in, but user does not have the required administrative role in Drupal
  if (!hasAdminRole) {
    return NextResponse.redirect(new URL(process.env.NEXT_PUBLIC_DRUPAL_UNAUTHORIZED_URL!, req.url));
  }

  return canvasMiddleware(req);
}

export const config = {
  matcher: ["/((?!api|_next/static|_next/image|favicon.ico).*)"],
};
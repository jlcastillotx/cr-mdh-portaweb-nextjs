import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";

const DRUPAL_URL = process.env.NEXT_PUBLIC_DRUPAL_BASE_URL!;

async function refreshDrupalToken(
  token: Record<string, unknown> & { refreshToken?: string },
) {
  try {
    const response = await fetch(`${DRUPAL_URL}/oauth/token`, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        grant_type: "refresh_token",
        client_id: process.env.DRUPAL_CLIENT_ID!,
        client_secret: process.env.DRUPAL_CLIENT_SECRET!,
        refresh_token: token.refreshToken ?? "",
      }),
    });

    const refreshed = await response.json();
    if (!response.ok) throw refreshed;

    return {
      ...token,
      accessToken: refreshed.access_token,
      refreshToken: refreshed.refresh_token ?? token.refreshToken,
      accessTokenExpires: Date.now() + refreshed.expires_in * 1000,
    };
  } catch {
    // User was blocked/deleted in Drupal or refresh token expired
    return { ...token, error: "RefreshAccessTokenError" };
  }
}

export const { handlers, signIn, signOut, auth } = NextAuth({
  providers: [
    Credentials({
      credentials: {
        username: { label: "Username", type: "text" },
        password: { label: "Password", type: "password" },
      },
      async authorize(credentials) {
        if (!credentials?.username || !credentials?.password) return null;

        // 1. Verify user exists & password is valid via Simple OAuth
        const tokenRes = await fetch(`${DRUPAL_URL}/oauth/token`, {
          method: "POST",
          headers: { "Content-Type": "application/x-www-form-urlencoded" },
          body: new URLSearchParams({
            grant_type: "password",
            client_id: process.env.DRUPAL_CLIENT_ID!,
            client_secret: process.env.DRUPAL_CLIENT_SECRET!,
            username: String(credentials.username),
            password: String(credentials.password),
          }),
        });

        if (!tokenRes.ok) return null;
        const tokens = await tokenRes.json();

        // 2. Verify active status & fetch Drupal roles via JSON:API
        const userRes = await fetch(
          `${DRUPAL_URL}/jsonapi/user/user?filter[name]=${encodeURIComponent(
            String(credentials.username)
          )}&include=roles`,
          {
            headers: {
              Authorization: `Bearer ${tokens.access_token}`,
              Accept: "application/vnd.api+json",
            },
          }
        );

        if (!userRes.ok) return null;
        const userJson = await userRes.json();
        const user = userJson.data?.[0];

        // Reject if user is missing or blocked in Drupal
        if (!user || user.attributes.status !== true) return null;

        const roles: string[] =
          Array.isArray(userJson.included)
            ? userJson.included
                .map((role: unknown) =>
                  typeof role === "object" &&
                  role !== null &&
                  "attributes" in role &&
                  typeof role.attributes === "object" &&
                  role.attributes !== null &&
                  "drupal_internal__id" in role.attributes &&
                  typeof role.attributes.drupal_internal__id === "string"
                    ? role.attributes.drupal_internal__id
                    : null
                )
                .filter((role: string | null): role is string => role !== null)
            : [];

        const permissionsRes = await fetch(
          `${DRUPAL_URL}/api/authentication-user-mapping/permissions`,
          {
            headers: {
              Authorization: `Bearer ${tokens.access_token}`,
              Accept: "application/json",
            },
          }
        );
        if (!permissionsRes.ok) return null;
        const permissionsJson = await permissionsRes.json();
        const permissions: string[] =
          Array.isArray(permissionsJson.permissions)
            ? permissionsJson.permissions.filter(
                (permission: unknown): permission is string =>
                  typeof permission === "string"
              )
            : [];
        return {
          id: user.id,
          name: user.attributes.display_name || user.attributes.name,
          email: user.attributes.mail,
          roles,
          permissions,
          accessToken: tokens.access_token,
          refreshToken: tokens.refresh_token,
          expiresIn: tokens.expires_in,
        };
      },
    }),
  ],
  callbacks: {
    async jwt({ token, user }) {
      // Initial sign-in
      if (user) {
        return {
          ...token,
          roles: user.roles,
          permissions: user.permissions,
          accessToken: user.accessToken,
          refreshToken: user.refreshToken,
          accessTokenExpires: Date.now() + user.expiresIn * 1000,
        };
      }
      // Return existing token if still valid (with 30s buffer)
      if (Date.now() < (token.accessTokenExpires as number) - 30_000) {
        return token;
      }
      // Refresh token when expired (re-verifies Drupal account status)
      return refreshDrupalToken(token);
    },
    async session({ session, token }) {
      session.user.id = token.sub ?? '';
      session.user.roles = Array.isArray(token.roles)
        ? token.roles.filter((role): role is string => typeof role === 'string')
        : [];
      session.user.permissions = Array.isArray(token.permissions)
        ? token.permissions.filter((permission): permission is string => typeof permission === 'string')
        : [];
      session.accessToken =
        typeof token.accessToken === 'string' ? token.accessToken : undefined;
      session.error = typeof token.error === 'string' ? token.error : undefined;
      return session;
    },
  },
});
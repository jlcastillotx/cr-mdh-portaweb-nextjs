'use server';

import { auth, signIn, signOut } from '@/auth';
import { AuthError } from 'next-auth';
import { unstable_rethrow } from 'next/navigation';

const DRUPAL_URL = process.env.NEXT_PUBLIC_DRUPAL_BASE_URL!;

export async function login(
  username: string,
  password: string,
  callbackUrl: string = '/admin'
): Promise<string | null> {
  if (
    !callbackUrl.startsWith('/') ||
    callbackUrl.startsWith('//') ||
    callbackUrl.includes('\\') ||
    new URL(callbackUrl, 'http://localhost').origin !== 'http://localhost'
  ) {
    return 'Invalid redirect URL.';
  }

  try {
    await signIn('credentials', {
      username,
      password,
      redirectTo: callbackUrl,
    });
    return null;
  } catch (error) {
    unstable_rethrow(error);
    console.error('Login error:', error);
    if (error instanceof AuthError) {
      if (error.type === 'CredentialsSignin') {
        return 'Invalid username or password, or your account is inactive.';
      }
      return 'Unable to sign in right now. Please try again.';
    }
    throw error;
  }
}

export async function logoutAction() {
  const session = await auth();
  const accessToken = session?.accessToken;

  // 1. Revoke the token in Drupal so it is immediately invalidated server-side
  if (accessToken) {
    try {
      await fetch(`${DRUPAL_URL}/oauth/revoke`, {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({
          token: accessToken,
          token_type_hint: "access_token",
          client_id: process.env.DRUPAL_CLIENT_ID!,
          client_secret: process.env.DRUPAL_CLIENT_SECRET!,
        }),
      });
    } catch {
      // Proceed with local sign-out even if Drupal is temporarily unreachable
    }
  }

  // 2. Clear the Next.js Auth.js session cookie and redirect
  await signOut({ redirectTo: process.env.NEXT_PUBLIC_LOGIN_URL });
}
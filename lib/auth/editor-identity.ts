import 'server-only';

import { auth } from '@/auth';
import type { EditorIdentity } from '@/lib/editor-auth';

export async function getAuthenticatedEditorIdentity(): Promise<EditorIdentity | null> {
  const session = await auth();
  if (
    !session ||
    session.error === 'RefreshAccessTokenError' ||
    !session.user.id ||
    !session.user.roles.includes('administrator')
  ) {
    return null;
  }

  const drupalUrl = process.env.NEXT_PUBLIC_DRUPAL_BASE_URL;
  if (!drupalUrl) {
    throw new Error('NEXT_PUBLIC_DRUPAL_BASE_URL is required for editor identity.');
  }

  return {
    issuer: new URL(drupalUrl).origin,
    subject: session.user.id,
  };
}

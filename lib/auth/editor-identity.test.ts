import { beforeEach, expect, it, vi } from 'vitest';

const auth = vi.hoisted(() => vi.fn());

vi.mock('server-only', () => ({}));
vi.mock('@/auth', () => ({ auth }));

import { getAuthenticatedEditorIdentity } from './editor-identity';

beforeEach(() => {
  auth.mockReset();
  vi.stubEnv('NEXT_PUBLIC_DRUPAL_BASE_URL', 'https://drupal.example.com');
});

it('uses the Drupal user UUID for an administrator bridge identity', async () => {
  auth.mockResolvedValue({
    user: { id: 'user-uuid', roles: ['administrator'] },
  });

  await expect(getAuthenticatedEditorIdentity()).resolves.toEqual({
    issuer: 'https://drupal.example.com',
    subject: 'user-uuid',
  });
});

it('rejects sessions without the administrator role', async () => {
  auth.mockResolvedValue({
    user: { id: 'user-uuid', roles: ['content_editor'] },
  });

  await expect(getAuthenticatedEditorIdentity()).resolves.toBeNull();
});

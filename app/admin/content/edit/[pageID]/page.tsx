import {
  fetchPage,
  isPageRedirect,
  toNextMetadata,
} from '@drupal-canvas/headless-next';
import type { Metadata } from 'next';
import { notFound, permanentRedirect, redirect } from 'next/navigation';
import { cache } from 'react';
import { canvasPagePath, getCanvasPages } from '@/lib/content';
import { getAuthenticatedEditorIdentity } from '@/lib/auth/editor-identity';
import EditorLayout from './EditorLayout';

export const dynamic = 'force-dynamic';

interface CatchAllPageProps {
  params: Promise<{ pageID: string }>;
}

const getPage = cache(async (path: string, params: CatchAllPageProps['params']) => {
  const { pageID } = await params;

  let pagePath = path;
  if (pageID && /^\d+$/.test(pageID)) {
    const pages = await getCanvasPages();
    const canvasPage = pages.find(
      (page) => page.drupal_internal__id === Number(pageID),
    );
    if (!canvasPage) {
      return null;
    }

    pagePath = canvasPagePath(canvasPage);
  }

  const page = await fetchPage(pagePath);
  console.log('canvas page new', pagePath, JSON.stringify(page, null, 2));
  // modify here if needed, e.g. page.content = transform(page.content)
  return page;
});

async function getPath(params: CatchAllPageProps['params']) {
  const { pageID } = await params;
  return `/admin/content/edit/${encodeURIComponent(pageID)}`;
}

export async function generateMetadata({
  params,
}: CatchAllPageProps): Promise<Metadata> {
  const page = await getPage(await getPath(params), params);
  return page && !isPageRedirect(page) ? toNextMetadata(page.head) : {};
}

export default async function ContentEditPage({ params }: CatchAllPageProps) {
  if (!(await getAuthenticatedEditorIdentity())) {
    const callbackUrl = await getPath(params);
    redirect(`${process.env.NEXT_PUBLIC_LOGIN_URL}?callbackUrl=${encodeURIComponent(callbackUrl)}`);
  }

  const { pageID } = await params;
  if (!/^\d+$/.test(pageID)) {
    notFound();
  }

  const page = await getPage(await getPath(params), params);

  if (!page) {
    notFound();
  }

  if (isPageRedirect(page)) {
    const { statusCode, url } = page.redirect;
    if (statusCode === 301 || statusCode === 308) {
      permanentRedirect(url);
    }
    redirect(url);
  }

  return <EditorLayout key={pageID} page={page} pageID={pageID} />;
}

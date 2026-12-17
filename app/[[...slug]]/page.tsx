import CanvasComponentTree from '@drupal-canvas/headless-next/CanvasComponentTree';
import {
  fetchPage,
  isPageRedirect,
  toNextMetadata,
} from '@drupal-canvas/headless-next';
import type { Metadata } from 'next';
import { draftMode } from 'next/headers';
import { notFound, permanentRedirect, redirect } from 'next/navigation';
import { cache } from 'react';

export const dynamic = 'force-dynamic';

interface CatchAllPageProps {
  params: Promise<{ slug?: string[] }>;
  searchParams?: Promise<Record<string, string | string[] | undefined>>;
}

const getPage = cache(async (path: string) => {
  const page = await fetchPage(path);
  if (process.env.DEBUG_CANVAS_PAGE === 'true') {
    console.log('canvas page', path, JSON.stringify(page, null, 2));
  }
  // modify here if needed, e.g. page.content = transform(page.content)
  return page;
});

const CANVAS_PREVIEW_KEYS = [
  '_canvas_pageVariant',
  '_canvas_excludeAutoSave',
  '_canvas_viewMode',
  '_canvas_language',
] as const;

async function getPath(
  params: CatchAllPageProps['params'],
  searchParams: CatchAllPageProps['searchParams'],
) {
  const { slug } = await params;
  const path = `/${(slug ?? []).map(encodeURIComponent).join('/')}`;

  // Only forward Canvas preview keys, and only in Draft_Mode.
  const { isEnabled } = await draftMode();
  if (!isEnabled || !searchParams) {
    return path;
  }
  const resolved = await searchParams;
  const query = new URLSearchParams();
  for (const key of CANVAS_PREVIEW_KEYS) {
    const value = resolved[key];
    const single = Array.isArray(value) ? value[0] : value;
    if (single !== undefined) {
      query.set(key, single);
    }
  }
  const qs = query.toString();
  return qs ? `${path}?${qs}` : path;
}

export async function generateMetadata({
  params,
  searchParams,
}: CatchAllPageProps): Promise<Metadata> {
  const page = await getPage(await getPath(params, searchParams));
  return page && !isPageRedirect(page) ? toNextMetadata(page.head) : {};
}

export default async function CatchAllPage({
  params,
  searchParams,
}: CatchAllPageProps) {
  const page = await getPage(await getPath(params, searchParams));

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

  return <CanvasComponentTree tree={page.content} context={page.context} />;
}

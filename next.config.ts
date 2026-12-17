import { withCanvas } from '@drupal-canvas/headless-next/config';
import { NextConfig } from 'next';

const nextConfig: NextConfig = {
  output: 'standalone',
  // Serve Drupal public files from the frontend origin. Same-origin URLs keep
  // CSS masks on SVG icons working without CORS headers on Drupal.
  async rewrites() {
    const drupalUrl = (process.env.CANVAS_SITE_URL ?? '').replace(/\/$/, '');
    if (!drupalUrl) return [];
    return [
      {
        source: '/sites/default/files/:path*',
        destination: `${drupalUrl}/sites/default/files/:path*`,
      },
    ];
  },
};

export default withCanvas(nextConfig);

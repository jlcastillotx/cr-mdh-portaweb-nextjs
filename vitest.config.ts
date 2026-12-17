import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    server: {
      deps: {
        inline: [
          '@drupal-canvas/headless-react',
          '@drupal-canvas/headless',
          'drupal-canvas',
        ],
      },
    },
  },
});

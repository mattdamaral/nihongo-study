/// <reference types="vitest/config" />
import { defineConfig } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig(({ mode }) => {
  // GitHub Pages serves the live app from /<repo-name>/ and the dev copy
  // (`--mode dev`, see deploy.yml) from /<repo-name>/dev/.
  const isDev = mode === 'dev';
  const base = isDev ? '/nihongo-study/dev/' : '/nihongo-study/';
  return {
    base,
    plugins: [
      VitePWA({
        registerType: 'autoUpdate',
        injectRegister: 'auto',
        manifest: {
          name: isDev ? 'Nihongo Study (dev)' : 'Nihongo Study',
          short_name: isDev ? 'Nihongo dev' : 'Nihongo',
          description: 'Learn the Japanese words you want, when you want.',
          lang: 'en',
          start_url: base,
          scope: base,
          display: 'standalone',
          background_color: '#061826',
          theme_color: isDev ? '#f2935c' : '#061826',
          icons: [
            { src: 'icons/icon-192.png', sizes: '192x192', type: 'image/png' },
            { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png' },
            { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
          ],
        },
        workbox: {
          globPatterns: ['**/*.{js,css,html,svg,png}'],
          // The live app's service worker also covers /dev/; it must not answer those pages with the live app.
          navigateFallbackDenylist: isDev ? [] : [/\/dev\//],
          runtimeCaching: [
            {
              urlPattern: /^https:\/\/fonts\.(googleapis|gstatic)\.com\/.*/,
              handler: 'StaleWhileRevalidate',
              options: { cacheName: 'google-fonts', expiration: { maxEntries: 150 } },
            },
          ],
        },
      }),
    ],
    test: { environment: 'node' },
  };
});

// Konfiguracja Vite. "base" = nazwa repozytorium, bo strona działa
// pod adresem https://<użytkownik>.github.io/e8-mole/
import { defineConfig } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  base: '/e8-mole/',
  plugins: [
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['favicon.svg', 'icons/*.png'],
      manifest: {
        name: 'E8 Mole',
        short_name: 'E8 Mole',
        description: 'Nauka do egzaminu ósmoklasisty: polski, matematyka, angielski.',
        lang: 'pl',
        start_url: '/e8-mole/',
        scope: '/e8-mole/',
        display: 'standalone',
        background_color: '#f7f3ee',
        theme_color: '#f7f3ee',
        icons: [
          { src: 'icons/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icons/icon-512-maskable.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        // Zapisz w pamięci wszystko: kod, style, treść lekcji (JSON jest w paczkach JS) i dźwięki.
        globPatterns: ['**/*.{js,css,html,svg,png,mp3,json,webmanifest}'],
        maximumFileSizeToCacheInBytes: 4 * 1024 * 1024,
        navigateFallback: 'index.html',
      },
    }),
  ],
});

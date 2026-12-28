import { defineConfig } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  // Serve real 404s in development instead of falling back to index.html.
  appType: 'mpa',
  build: {
    rolldownOptions: {
      input: ['index.html', 'resume.html', '404.html'],
    },
  },
  plugins: [
    VitePWA({
      strategies: 'injectManifest',
      srcDir: 'src',
      filename: 'service-worker.ts',
      // Registered in src/main.ts.
      injectRegister: false,
      // Uses public/manifest.json.
      manifest: false,
      injectManifest: {
        globPatterns: ['*.html', 'assets/*.{css,js}', 'img/dist/**/*'],
      },
    }),
  ],
});

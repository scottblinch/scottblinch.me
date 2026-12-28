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
            filename: 'service-worker.js',
            // Registered in src/main.js.
            injectRegister: false,
            // Uses public/manifest.json.
            manifest: false,
            workbox: {
                globPatterns: ['*.html', 'assets/*.{css,js,woff2}', 'img/dist/**/*'],
                // Font Awesome requests its fonts with a ?v= parameter.
                ignoreURLParametersMatching: [/^v$/, /^utm_/, /^fbclid$/],
                importScripts: ['sw-cleanup.js'],
                // The plugin's default would serve index.html for every unknown URL.
                navigateFallback: null,
                clientsClaim: true,
                skipWaiting: true,
                inlineWorkboxRuntime: true,
            },
        }),
    ],
});

import {
  cleanupOutdatedCaches,
  matchPrecache,
  precacheAndRoute,
  type PrecacheEntry,
} from 'workbox-precaching';
import { NavigationRoute, registerRoute } from 'workbox-routing';

declare const self: ServiceWorkerGlobalScope & { __WB_MANIFEST: PrecacheEntry[] };

const SLOW_NETWORK_MS = 3000;

// Prefer the network for pages, so updates show up straight away. Fall back to
// the saved copy when offline or when the network is too slow.
async function loadPage(request: Request): Promise<Response> {
  const network = fetch(request);
  const timeout = new Promise<undefined>((resolve) => {
    setTimeout(resolve, SLOW_NETWORK_MS);
  });

  try {
    const response = await Promise.race([network, timeout]);
    if (response) {
      return response;
    }
  } catch {
    // Offline, so use the saved copy.
  }

  const { pathname } = new URL(request.url);
  const saved = await matchPrecache(pathname.endsWith('/') ? `${pathname}index.html` : pathname);
  return saved ?? network;
}

self.addEventListener('install', () => {
  void self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(self.clients.claim());
  event.waitUntil(deleteLegacyCaches());
});

// sw-precache generated the service worker before Workbox did.
async function deleteLegacyCaches(): Promise<void> {
  const names = await caches.keys();
  await Promise.all(
    names.filter((name) => name.startsWith('sw-precache-')).map((name) => caches.delete(name)),
  );
}

// Registered before precacheAndRoute, which would serve saved pages first.
registerRoute(new NavigationRoute(({ request }) => loadPage(request)));
cleanupOutdatedCaches();
precacheAndRoute(self.__WB_MANIFEST);

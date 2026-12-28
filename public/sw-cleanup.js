// Imported by the service worker. Deletes caches left behind by sw-precache,
// which generated the service worker before Workbox did.
self.addEventListener('activate', (event) => {
    event.waitUntil(
        caches
            .keys()
            .then((names) =>
                Promise.all(
                    names
                        .filter((name) => name.startsWith('sw-precache-'))
                        .map((name) => caches.delete(name)),
                ),
            ),
    );
});

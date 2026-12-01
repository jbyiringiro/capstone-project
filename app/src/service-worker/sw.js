// The offline service worker (vite-plugin-pwa, injectManifest). It does what the generated worker
// did (same precache list, same routes, updates applied at once) and installs the precache several
// files at a time, with the open page's help on a first visit: see fill-precache.js.
import { cacheNames, clientsClaim } from 'workbox-core'
import { cleanupOutdatedCaches, createHandlerBoundToURL, getCacheKeyForURL, precacheAndRoute } from 'workbox-precaching'
import { NavigationRoute, registerRoute } from 'workbox-routing'
import { CacheFirst } from 'workbox-strategies'
import { ExpirationPlugin } from 'workbox-expiration'
import { fillPrecache, offerPrecacheToPages } from './fill-precache.js'

const entries = self.__WB_MANIFEST

self.skipWaiting()
clientsClaim()
precacheAndRoute(entries)
self.addEventListener('install', event => {
  const precache = { entries, cacheName: cacheNames.precache, cacheKeyFor: getCacheKeyForURL }
  event.waitUntil(Promise.all([
    fillPrecache(precache),
    offerPrecacheToPages({ ...precache, scope: self.registration.scope, clients: self.clients }).catch(() => 0)
  ]))
})
cleanupOutdatedCaches()
registerRoute(new NavigationRoute(createHandlerBoundToURL('index.html')))
// Pictures, speech and the model: cache-first, so a file fetched at any time stays available offline.
registerRoute(
  ({ url }) => /\/(photos|symbols|audio|models)\//.test(url.pathname),
  new CacheFirst({ cacheName: 'vuga-licensed-media-v1', plugins: [new ExpirationPlugin({ maxEntries: 2000 })] }),
  'GET'
)

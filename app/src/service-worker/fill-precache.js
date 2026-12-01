// Workbox 7 downloads the precache one file at a time (PrecacheController.install). On the live site
// a file takes about 0.6 s, so the 1,868 pictures, sounds and app files took over 15 minutes, longer
// than browsers let an install run, and the board never became usable offline. This fills the same
// cache under the same keys several files at a time while Workbox works through its list. Workbox
// skips every file it finds already cached and fetches the rest itself, so a file that fails here
// is retried there, and a file that fails there still fails the install, as before.
//
// A service worker's own requests are limited too: Edge and Chrome kept at most four of them in
// flight, whatever the latency (measured 1 December 2026), which still took about 400 s at 0.6 s a
// file. A page is not limited that way, so on a first visit the worker also hands the list to the
// open pages (offerPrecacheToPages) and the page fills the cache with the same function
// (assistFirstInstall). Page and worker start from opposite ends of the list.
export async function fillPrecache({ entries, cacheName, cacheKeyFor, concurrency = 12, reverse = false, fetchFile = fetchFresh, openCache = name => caches.open(name) }) {
  const cache = await openCache(cacheName)
  const urls = entries.map(entry => (typeof entry === 'string' ? entry : entry.url))
  if (reverse) urls.reverse()
  let next = 0, stored = 0
  async function worker() {
    while (next < urls.length) {
      const url = urls[next++]
      const key = cacheKeyFor(url)
      if (!key || await cache.match(key)) continue
      try {
        const response = await fetchFile(url)
        // Workbox copies a redirected response before caching it; leave those, and failures, to it.
        if (response.ok && !response.redirected) {
          await cache.put(key, response)
          stored++
        }
      } catch {
        // Workbox fetches this file itself.
      }
    }
  }
  await Promise.all(Array.from({ length: Math.min(concurrency, urls.length) }, worker))
  return stored
}

// As Workbox does for a precached file: past the HTTP cache, so a new revision is really fetched.
const fetchFresh = url => fetch(url, { cache: 'reload', credentials: 'same-origin' })

export const PRECACHE_LIST = 'vuga-precache-list'

// In the installing worker: tells every open page of this app which files to cache and under which
// keys. URLs are absolute so a page at any path fetches the same files.
export async function offerPrecacheToPages({ entries, cacheName, cacheKeyFor, scope, clients }) {
  const items = entries.map(entry => (typeof entry === 'string' ? entry : entry.url))
    .map(url => ({ url: new URL(url, scope).href, key: cacheKeyFor(url) })).filter(item => item.key)
  const pages = await clients.matchAll({ type: 'window', includeUncontrolled: true })
  for (const page of pages) page.postMessage({ type: PRECACHE_LIST, cacheName, items })
  return pages.length
}

// In the page, before the worker is registered: on a first visit only, fills the precache from the
// list the installing worker sends. Once a worker controls the page it would answer these requests
// from its own, older cache, so an update is left to the new worker, which then has few files to get.
export function assistFirstInstall({ container = globalThis.navigator?.serviceWorker, concurrency = 12, fill = fillPrecache } = {}) {
  if (!container || container.controller) return false
  let started = false
  container.addEventListener('message', event => {
    const { type, cacheName, items } = event.data ?? {}
    if (type !== PRECACHE_LIST || started || container.controller || !Array.isArray(items)) return
    started = true
    const keys = new Map(items.map(item => [item.url, item.key]))
    fill({ entries: items.map(item => item.url), cacheName, cacheKeyFor: url => keys.get(url), concurrency, reverse: true })
      .catch(() => {}) // The worker and Workbox fetch whatever the page could not.
      .finally(() => { started = false })
  })
  container.startMessages?.()
  return true
}

import { describe, expect, it } from 'vitest'
import { PRECACHE_LIST, assistFirstInstall, fillPrecache, offerPrecacheToPages } from '../../src/service-worker/fill-precache.js'

function memoryCache(initial = []) {
  const stored = new Map(initial.map(key => [key, 'cached']))
  return { stored, match: async key => stored.get(key), put: async (key, response) => { stored.set(key, response) } }
}
const keyOf = url => `${url}?__WB_REVISION__=1`
const ok = (extra = {}) => ({ ok: true, redirected: false, ...extra })

describe('fillPrecache', () => {
  it('stores every file under its precache key, never more than `concurrency` downloads at once', async () => {
    const cache = memoryCache()
    let open = 0, most = 0
    const fetchFile = async () => {
      most = Math.max(most, ++open)
      await new Promise(resolve => setTimeout(resolve, 5))
      open--
      return ok()
    }
    const entries = Array.from({ length: 40 }, (_, i) => ({ url: `audio/rw/${i}.wav`, revision: '1' }))
    const stored = await fillPrecache({ entries, cacheName: 'precache', cacheKeyFor: keyOf, concurrency: 6, fetchFile, openCache: async () => cache })
    expect(stored).toBe(40)
    expect(most).toBe(6)
    expect([...cache.stored.keys()].sort()).toEqual(entries.map(entry => keyOf(entry.url)).sort())
  })

  it('skips files already cached and files Workbox does not know', async () => {
    const cache = memoryCache([keyOf('index.html')])
    const fetched = []
    const fetchFile = async url => { fetched.push(url); return ok() }
    const cacheKeyFor = url => (url === 'unknown.js' ? undefined : keyOf(url))
    await fillPrecache({ entries: ['index.html', 'unknown.js', { url: 'models/kn_trigram.json' }], cacheName: 'precache', cacheKeyFor, fetchFile, openCache: async () => cache })
    expect(fetched).toEqual(['models/kn_trigram.json'])
  })

  it('leaves failed, unsuccessful and redirected downloads to Workbox without failing', async () => {
    const cache = memoryCache()
    const responses = {
      'a.wav': () => { throw new TypeError('Failed to fetch') },
      'b.wav': () => ok({ ok: false }),
      'c.wav': () => ok({ redirected: true }),
      'd.wav': () => ok()
    }
    const stored = await fillPrecache({ entries: Object.keys(responses), cacheName: 'precache', cacheKeyFor: keyOf, fetchFile: async url => responses[url](), openCache: async () => cache })
    expect(stored).toBe(1)
    expect([...cache.stored.keys()]).toEqual([keyOf('d.wav')])
  })

  it('works from the end of the list when asked, so a page and the worker do not fetch the same files', async () => {
    const cache = memoryCache()
    const fetched = []
    await fillPrecache({ entries: ['a', 'b', 'c'], cacheName: 'precache', cacheKeyFor: keyOf, concurrency: 1, reverse: true, fetchFile: async url => { fetched.push(url); return ok() }, openCache: async () => cache })
    expect(fetched).toEqual(['c', 'b', 'a'])
  })
})

describe('first-visit help from the page', () => {
  function fakeContainer(controller = null) {
    const listeners = []
    return { controller, started: 0, startMessages() { this.started++ }, addEventListener: (type, fn) => listeners.push(fn), send: data => listeners.forEach(fn => fn({ data })) }
  }

  it('offers every known file to the open pages with absolute URLs and Workbox keys', async () => {
    const sent = []
    const clients = { matchAll: async options => { expect(options).toEqual({ type: 'window', includeUncontrolled: true }); return [{ postMessage: m => sent.push(m) }, { postMessage: m => sent.push(m) }] } }
    const cacheKeyFor = url => (url === 'unknown.js' ? undefined : keyOf(url))
    const pages = await offerPrecacheToPages({ entries: ['index.html', { url: 'audio/rw/WANT.wav' }, 'unknown.js'], cacheName: 'precache', cacheKeyFor, scope: 'https://vuga.example/', clients })
    expect(pages).toBe(2)
    expect(sent[0]).toEqual({ type: PRECACHE_LIST, cacheName: 'precache', items: [
      { url: 'https://vuga.example/index.html', key: keyOf('index.html') },
      { url: 'https://vuga.example/audio/rw/WANT.wav', key: keyOf('audio/rw/WANT.wav') }
    ] })
  })

  it('fills the cache from the end of the list on a first visit, once, with the keys the worker sent', async () => {
    const container = fakeContainer()
    const calls = []
    let finish
    const fill = options => { calls.push(options); return new Promise(resolve => { finish = resolve }) }
    expect(assistFirstInstall({ container, fill })).toBe(true)
    expect(container.started).toBe(1)
    container.send({ type: 'something-else' })
    const items = [{ url: 'https://vuga.example/a.wav', key: 'k-a' }, { url: 'https://vuga.example/b.wav', key: 'k-b' }]
    container.send({ type: PRECACHE_LIST, cacheName: 'precache', items })
    container.send({ type: PRECACHE_LIST, cacheName: 'precache', items })
    expect(calls).toHaveLength(1)
    expect(calls[0]).toMatchObject({ entries: ['https://vuga.example/a.wav', 'https://vuga.example/b.wav'], cacheName: 'precache', reverse: true, concurrency: 12 })
    expect(calls[0].cacheKeyFor('https://vuga.example/b.wav')).toBe('k-b')
    finish(2)
  })

  it('leaves an update to the new worker when a worker already controls the page', () => {
    const container = fakeContainer({ state: 'activated' })
    expect(assistFirstInstall({ container, fill: () => { throw new Error('must not fill') } })).toBe(false)
    expect(assistFirstInstall({ container: undefined })).toBe(false)
  })
})


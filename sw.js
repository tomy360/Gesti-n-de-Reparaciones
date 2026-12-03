/* Fijo Taller · Service worker
   ---------------------------------------------------------------------------
   Guarda el shell de la app para que abra rápido y funcione sin conexión con
   los últimos datos cargados. Las consultas a Supabase nunca se cachean.

   Estrategia:
   - Navegación: red primero, cache como respaldo offline.
   - Archivos estáticos: cache primero y actualización en segundo plano.
   - js/config.js: red primero para que un cambio de credenciales se aplique.
*/

const VERSION = 'v4'
const SHELL_CACHE = `fijo-taller-shell-${VERSION}`
const ASSET_CACHE = `fijo-taller-assets-${VERSION}`

const SHELL_FILES = [
  './',
  './index.html',
  './manifest.webmanifest',
  './css/styles.css',
  './js/app.js',
  './js/config.js',
  './js/constants.js',
  './js/utils.js',
  './js/icons.js',
  './js/ui.js',
  './js/api.js',
  './js/api-demo.js',
  './js/forms.js',
  './js/messages.js',
  './js/print.js',
  './js/views/dashboard.js',
  './js/views/orders.js',
  './js/views/order-card.js',
  './js/views/clients.js',
  './js/views/equipment.js',
  './js/views/inventory.js',
  './js/views/agenda.js',
  './js/views/reports.js',
  './js/views/settings.js',
  './vendor/supabase.min.js',
  './assets/icon.svg',
  './assets/icon-192.png',
  './assets/icon-512.png',
  './assets/icon-maskable-512.png',
  './assets/apple-touch-icon.png',
]

self.addEventListener('install', (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(SHELL_CACHE)
      await Promise.all(
        SHELL_FILES.map(async (file) => {
          try {
            await cache.add(new Request(file, { cache: 'reload' }))
          } catch {
            /* Si un archivo opcional falla, la app igual puede instalarse. */
          }
        }),
      )
      await self.skipWaiting()
    })(),
  )
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys()
      await Promise.all(
        keys
          .filter((key) => key !== SHELL_CACHE && key !== ASSET_CACHE)
          .map((key) => caches.delete(key)),
      )
      await self.clients.claim()
    })(),
  )
})

const isCacheable = (request) => {
  if (request.method !== 'GET') return false
  const url = new URL(request.url)
  if (url.origin !== self.location.origin) return false
  if (url.pathname.endsWith('/sw.js')) return false
  return true
}

const networkFirst = async (request, fallbackUrl) => {
  const cache = await caches.open(SHELL_CACHE)
  try {
    const response = await fetch(request)
    if (response && response.ok) cache.put(request, response.clone())
    return response
  } catch {
    return (
      (await cache.match(request, { ignoreSearch: true })) ||
      (fallbackUrl ? await cache.match(fallbackUrl) : undefined) ||
      new Response('Sin conexión', {
        status: 503,
        headers: { 'Content-Type': 'text/plain; charset=utf-8' },
      })
    )
  }
}

const cacheFirst = async (request) => {
  const cached = await caches.match(request, { ignoreSearch: true })
  if (cached) {
    fetch(request)
      .then(async (response) => {
        if (response && response.ok) {
          const cache = await caches.open(ASSET_CACHE)
          await cache.put(request, response.clone())
        }
      })
      .catch(() => {})
    return cached
  }

  const response = await fetch(request)
  if (response && response.ok) {
    const cache = await caches.open(ASSET_CACHE)
    await cache.put(request, response.clone())
  }
  return response
}

self.addEventListener('fetch', (event) => {
  const { request } = event
  if (!isCacheable(request)) return

  const url = new URL(request.url)

  if (request.mode === 'navigate') {
    event.respondWith(networkFirst(request, './index.html'))
    return
  }

  if (url.pathname.endsWith('/js/config.js')) {
    event.respondWith(networkFirst(request))
    return
  }

  if (url.origin === self.location.origin) {
    event.respondWith(cacheFirst(request))
  }
})

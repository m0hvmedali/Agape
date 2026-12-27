import { precacheAndRoute } from 'workbox-precaching'

interface PrecacheManifestEntry {
  url: string
  revision: string | null
}

interface SwPushEvent extends Event {
  data?: { json: () => { title?: string; body?: string; url?: string } } | null
  waitUntil: (promise: Promise<unknown>) => void
}

interface SwNotificationClickEvent extends Event {
  notification: Notification & { data?: { url?: string } }
  waitUntil: (promise: Promise<unknown>) => void
}

interface SwWindowClient {
  url: string
  focus: () => Promise<SwWindowClient>
}

interface SwScope {
  __WB_MANIFEST: Array<string | PrecacheManifestEntry>
  skipWaiting: () => Promise<void>
  registration: ServiceWorkerRegistration
  clients: {
    claim: () => Promise<void>
    matchAll: (opts: { type: string; includeUncontrolled: boolean }) => Promise<SwWindowClient[]>
    openWindow: (url: string) => Promise<SwWindowClient | null>
  }
  addEventListener: (type: string, listener: (event: Event) => void) => void
}

const sw = self as unknown as SwScope

precacheAndRoute((self as unknown as SwScope).__WB_MANIFEST)

sw.addEventListener('install', () => {
  void sw.skipWaiting()
})

sw.addEventListener('activate', (event) => {
  const extendEvent = event as Event & { waitUntil: (promise: Promise<unknown>) => void }
  extendEvent.waitUntil(sw.clients.claim())
})

sw.addEventListener('message', (event) => {
  const msgEvent = event as MessageEvent<{ type?: string }>
  if (msgEvent.data?.type === 'SKIP_WAITING') {
    void sw.skipWaiting()
  }
})

sw.addEventListener('push', (event) => {
  const pushEvent = event as SwPushEvent
  if (!pushEvent.data) return

  try {
    const data = pushEvent.data.json()
    const title = data.title || 'Agape ❤️'
    const options: NotificationOptions = {
      body: data.body || 'New update in Our Book.',
      icon: '/pwa-192x192.png',
      badge: '/favicon-32x32.png',
      data: { url: data.url || '/' },
    }
    pushEvent.waitUntil(sw.registration.showNotification(title, options))
  } catch {
    // Ignore malformed push payloads
  }
})

sw.addEventListener('notificationclick', (event) => {
  const clickEvent = event as SwNotificationClickEvent
  clickEvent.notification.close()
  const targetUrl = clickEvent.notification.data?.url || '/'

  clickEvent.waitUntil(
    sw.clients
      .matchAll({ type: 'window', includeUncontrolled: true })
      .then((windowClients) => {
        for (const client of windowClients) {
          if ('focus' in client) {
            return client.focus()
          }
        }
        return sw.clients.openWindow(targetUrl)
      }),
  )
})

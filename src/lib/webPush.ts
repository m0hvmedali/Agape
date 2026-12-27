import { Capacitor } from '@capacitor/core'
import { supabase } from '@/lib/supabase'

function urlBase64ToUint8Array(base64String: string): Uint8Array<ArrayBuffer> {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4)
  const base64 = (base64String + padding).replaceAll('-', '+').replaceAll('_', '/')
  const rawData = window.atob(base64)
  const output = new Uint8Array(new ArrayBuffer(rawData.length))
  for (let i = 0; i < rawData.length; i += 1) {
    output[i] = rawData.charCodeAt(i)
  }
  return output
}

export function isWebPushSupported(): boolean {
  return (
    !Capacitor.isNativePlatform() &&
    typeof window !== 'undefined' &&
    'serviceWorker' in navigator &&
    'PushManager' in window &&
    'Notification' in window
  )
}

export function getWebPushPermission(): NotificationPermission | 'unsupported' {
  if (!isWebPushSupported()) return 'unsupported'
  return Notification.permission
}

export async function enableWebPushNotifications(): Promise<void> {
  if (!isWebPushSupported()) {
    throw new Error('System notifications require Chrome / Safari PWA in the browser.')
  }

  const permission = await Notification.requestPermission()
  if (permission !== 'granted') {
    throw new Error('Notification permission was not granted.')
  }

  const registration = await navigator.serviceWorker.ready

  const { data: keyData, error: keyError } = await supabase.functions.invoke<{
    publicKey?: string
  }>('notify-partner', {
    body: { action: 'get-vapid-key' },
  })

  if (keyError || !keyData?.publicKey) {
    throw new Error(keyError?.message || 'Could not load VAPID public key.')
  }

  let subscription = await registration.pushManager.getSubscription()
  if (!subscription) {
    subscription = await registration.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: urlBase64ToUint8Array(keyData.publicKey),
    })
  }

  const json = subscription.toJSON()
  const p256dh = json.keys?.p256dh
  const auth = json.keys?.auth
  if (!json.endpoint || !p256dh || !auth) {
    throw new Error('Browser did not return complete push keys.')
  }

  const { error: saveError } = await supabase.functions.invoke('notify-partner', {
    body: {
      action: 'save-subscription',
      endpoint: json.endpoint,
      p256dh,
      auth,
      userAgent: navigator.userAgent,
    },
  })

  if (saveError) {
    throw new Error(saveError.message || 'Could not save push subscription.')
  }
}

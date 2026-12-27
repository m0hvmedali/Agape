import { Capacitor, registerPlugin } from '@capacitor/core'
import { supabase } from '@/lib/supabase'

interface AgapeNotificationsPluginInterface {
  requestPermission: () => Promise<{ granted: boolean }>
  startService: (opts: {
    supabaseUrl: string
    supabaseAnonKey: string
    accessToken: string
    refreshToken: string
    userId: string
  }) => Promise<{ running: boolean }>
  stopService: () => Promise<{ running: boolean }>
  getStatus: () => Promise<{ running: boolean; granted: boolean }>
}

const AgapeNotifications = registerPlugin<AgapeNotificationsPluginInterface>('AgapeNotifications')

export function isNativeAndroid(): boolean {
  return Capacitor.isNativePlatform() && Capacitor.getPlatform() === 'android'
}

export async function getNativeNotificationStatus(): Promise<{
  running: boolean
  granted: boolean
}> {
  if (!isNativeAndroid()) return { running: false, granted: false }
  return AgapeNotifications.getStatus()
}

export async function startNativePinnedNotifications(): Promise<boolean> {
  if (!isNativeAndroid()) return false

  const perm = await AgapeNotifications.requestPermission()
  if (!perm.granted) {
    throw new Error('Notification permission was denied in Android settings.')
  }

  const {
    data: { session },
  } = await supabase.auth.getSession()

  const supabaseUrl = (import.meta.env.VITE_SUPABASE_URL as string | undefined) ?? ''
  const supabaseAnonKey = (import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined) ?? ''

  if (!session || !supabaseUrl || !supabaseAnonKey) {
    throw new Error('Sign in first so Agape can sync notifications.')
  }

  const res = await AgapeNotifications.startService({
    supabaseUrl,
    supabaseAnonKey,
    accessToken: session.access_token,
    refreshToken: session.refresh_token,
    userId: session.user.id,
  })

  return res.running
}

export async function stopNativePinnedNotifications(): Promise<void> {
  if (!isNativeAndroid()) return
  await AgapeNotifications.stopService()
}

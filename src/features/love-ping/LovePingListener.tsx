import { useEffect, useState } from 'react'
import { Bell, HeartPulse, X } from 'lucide-react'
import { useAuth } from '@/features/auth/useAuth'
import { supabase } from '@/lib/supabase'
import {
  getNativeNotificationStatus,
  isNativeAndroid,
  startNativePinnedNotifications,
} from '@/lib/nativeNotifications'
import {
  enableWebPushNotifications,
  getWebPushPermission,
  isWebPushSupported,
} from '@/lib/webPush'
import type { LovePingLog } from '@/types/database'

export function LovePingListener() {
  const { user } = useAuth()
  const [incomingPing, setIncomingPing] = useState<LovePingLog | null>(null)
  const [showPushPrompt, setShowPushPrompt] = useState(() => {
    return (
      isWebPushSupported() &&
      getWebPushPermission() === 'default' &&
      localStorage.getItem('agape_push_prompt_dismissed') !== '1'
    )
  })
  const [enablingPush, setEnablingPush] = useState(false)

  useEffect(() => {
    if (!user || !isNativeAndroid()) return
    void getNativeNotificationStatus()
      .then((status) => {
        if (status.running) {
          void startNativePinnedNotifications().catch(() => {})
        } else if (localStorage.getItem('agape_push_prompt_dismissed') !== '1') {
          setShowPushPrompt(true)
        }
      })
      .catch(() => {})
  }, [user])

  useEffect(() => {
    if (!user) return

    const channel = supabase
      .channel(`agape:love-ping:${user.id}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'love_ping_logs',
          filter: `recipient_id=eq.${user.id}`,
        },
        (payload) => {
          setIncomingPing(payload.new as LovePingLog)
        },
      )
      .subscribe()

    return () => {
      void supabase.removeChannel(channel)
    }
  }, [user])

  useEffect(() => {
    if (!incomingPing) return
    const timer = setTimeout(() => setIncomingPing(null), 5000)
    return () => clearTimeout(timer)
  }, [incomingPing])

  if (!incomingPing && user && showPushPrompt) {
    return (
      <div className="fixed top-4 inset-x-0 z-50 max-w-[448px] mx-auto px-lg pointer-events-none">
        <div className="pointer-events-auto bg-surface border border-terracotta/30 rounded-card px-md py-sm shadow-md flex items-center justify-between gap-sm">
          <div className="flex items-center gap-sm min-w-0">
            <span className="w-8 h-8 rounded-full bg-terracotta-tint text-terracotta-deep flex items-center justify-center shrink-0">
              <Bell className="w-4 h-4" strokeWidth={1.75} />
            </span>
            <p className="font-body text-body-sm text-on-surface truncate">
              {isNativeAndroid()
                ? 'فعّل إشعارات النظام وثبّت التطبيق'
                : 'فعّل إشعارات النظام عشان يوصلك كل جديد'}
            </p>
          </div>
          <div className="flex items-center gap-xs shrink-0">
            <button
              type="button"
              disabled={enablingPush}
              onClick={async () => {
                setEnablingPush(true)
                try {
                  if (isNativeAndroid()) {
                    await startNativePinnedNotifications()
                  } else {
                    await enableWebPushNotifications()
                  }
                  setShowPushPrompt(false)
                } catch {
                  setShowPushPrompt(false)
                } finally {
                  setEnablingPush(false)
                }
              }}
              className="px-sm py-xs rounded-full bg-terracotta-deep text-on-terracotta-deep font-label text-label-sm cursor-pointer"
            >
              {enablingPush ? '…' : 'تفعيل'}
            </button>
            <button
              type="button"
              aria-label="Dismiss notification prompt"
              onClick={() => {
                localStorage.setItem('agape_push_prompt_dismissed', '1')
                setShowPushPrompt(false)
              }}
              className="w-7 h-7 rounded-full hover:bg-surface-subtle flex items-center justify-center text-on-surface-muted cursor-pointer"
            >
              <X className="w-3.5 h-3.5" strokeWidth={1.75} />
            </button>
          </div>
        </div>
      </div>
    )
  }

  if (!incomingPing) return null

  return (
    <div className="fixed top-4 inset-x-0 z-50 max-w-[448px] mx-auto px-lg pointer-events-none">
      <div
        role="status"
        className="love-ping-glow pointer-events-auto bg-surface border border-terracotta/40 rounded-card px-lg py-md shadow-md flex items-center justify-between gap-md"
      >
        <div className="flex items-center gap-sm min-w-0">
          <span className="w-9 h-9 rounded-full bg-terracotta-tint text-terracotta-deep flex items-center justify-center shrink-0">
            <HeartPulse className="w-4 h-4 text-terracotta" strokeWidth={2} />
          </span>
          <div className="flex flex-col min-w-0">
            <span className="font-label text-label-sm text-terracotta-deep uppercase tracking-wider">
              Agape Notification
            </span>
            <p className="font-body text-body-sm text-on-surface truncate">
              {incomingPing.message_text}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setIncomingPing(null)}
          aria-label="Dismiss Love Ping"
          className="w-7 h-7 rounded-full hover:bg-surface-subtle flex items-center justify-center text-on-surface-muted shrink-0 cursor-pointer"
        >
          <X className="w-4 h-4" strokeWidth={1.75} />
        </button>
      </div>
    </div>
  )
}

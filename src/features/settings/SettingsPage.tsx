import { useEffect, useState, type FormEvent } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { ArrowLeft, Bell, Download, LogOut } from 'lucide-react'
import { Link } from 'react-router'
import { AppShell } from '@/components/layout/AppShell'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { useAuth } from '@/features/auth/useAuth'
import { useProfiles } from '@/features/days/useDays'
import { downloadBookJson, downloadBookMarkdown } from '@/features/settings/exportBook'
import { supabase } from '@/lib/supabase'
import {
  getNativeNotificationStatus,
  isNativeAndroid,
  startNativePinnedNotifications,
  stopNativePinnedNotifications,
} from '@/lib/nativeNotifications'
import {
  enableWebPushNotifications,
  getWebPushPermission,
  isWebPushSupported,
} from '@/lib/webPush'

export function SettingsPage() {
  const { user } = useAuth()
  const { data: profiles = [] } = useProfiles()
  const queryClient = useQueryClient()

  const myProfile = profiles.find((p) => p.id === user?.id)

  const [displayName, setDisplayName] = useState('')
  const [statusText, setStatusText] = useState('')
  const [bio, setBio] = useState('')
  const [startDate, setStartDate] = useState('2025-12-26')
  const [saving, setSaving] = useState(false)
  const [exportStatus, setExportStatus] = useState<string | null>(null)
  const [pushStatus, setPushStatus] = useState<string | null>(null)
  const [pushLoading, setPushLoading] = useState(false)
  const [pushPerm, setPushPerm] = useState(() => getWebPushPermission())
  const [nativeRunning, setNativeRunning] = useState(false)

  useEffect(() => {
    if (isNativeAndroid()) {
      void getNativeNotificationStatus()
        .then((s) => setNativeRunning(s.running))
        .catch(() => {})
    }
  }, [])

  useEffect(() => {
    if (myProfile) {
      setDisplayName(myProfile.display_name)
      setStatusText(myProfile.status_text)
      setBio(myProfile.bio)
      setStartDate(myProfile.relationship_start_date)
    }
  }, [myProfile])

  const handleSaveProfile = async (e: FormEvent) => {
    e.preventDefault()
    if (!user) return
    setSaving(true)
    await supabase
      .from('profiles')
      .update({
        display_name: displayName.trim(),
        status_text: statusText.trim(),
        bio: bio.trim(),
        relationship_start_date: startDate,
      })
      .eq('id', user.id)
    setSaving(false)
    queryClient.invalidateQueries({ queryKey: ['profiles'] })
  }

  const handleExport = async (format: 'json' | 'md') => {
    setExportStatus('Preparing export…')
    try {
      if (format === 'json') {
        await downloadBookJson()
      } else {
        await downloadBookMarkdown()
      }
      setExportStatus('Download started!')
    } catch {
      setExportStatus('Export failed — please try again.')
    }
  }

  const handleEnablePush = async () => {
    setPushLoading(true)
    setPushStatus(null)
    try {
      if (isNativeAndroid()) {
        const running = await startNativePinnedNotifications()
        setNativeRunning(running)
        setPushStatus('تم تثبيت Agape في شريط الإشعارات وتفعيل التنبيهات ✅')
      } else {
        await enableWebPushNotifications()
        setPushPerm(getWebPushPermission())
        setPushStatus('System notifications enabled on this device!')
      }
    } catch (err) {
      setPushPerm(getWebPushPermission())
      setPushStatus(err instanceof Error ? err.message : 'Could not enable notifications.')
    } finally {
      setPushLoading(false)
    }
  }

  const handleStopNativePush = async () => {
    setPushLoading(true)
    try {
      await stopNativePinnedNotifications()
      setNativeRunning(false)
      setPushStatus('تم إيقاف التثبيت في شريط الإشعارات.')
    } finally {
      setPushLoading(false)
    }
  }

  return (
    <AppShell showBottomNav={false}>
      <header className="sticky top-0 z-30 bg-background/95 border-b border-border px-lg py-md flex items-center gap-sm">
        <Link
          to="/space"
          aria-label="Back to Our Space"
          className="inline-flex items-center justify-center w-9 h-9 rounded-full text-on-surface hover:bg-surface-subtle transition-colors duration-150 shrink-0"
        >
          <ArrowLeft className="w-5 h-5" strokeWidth={1.75} />
        </Link>
        <h1 className="font-headline text-headline-md text-on-surface">Settings</h1>
      </header>

      <main className="flex-1 px-lg py-lg pb-16 flex flex-col gap-xl">
        {/* Profile & Live Status */}
        <form
          onSubmit={handleSaveProfile}
          className="bg-surface border border-border rounded-card p-lg flex flex-col gap-md"
        >
          <h2 className="font-title text-title-sm text-on-surface">Profile &amp; Live Status</h2>

          <div className="flex flex-col gap-xs">
            <label htmlFor="s-name" className="font-label text-label-sm text-on-surface-muted">
              Display Name
            </label>
            <Input
              id="s-name"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
            />
          </div>

          <div className="flex flex-col gap-xs">
            <label htmlFor="s-status" className="font-label text-label-sm text-on-surface-muted">
              Live Status Pill
            </label>
            <Input
              id="s-status"
              placeholder="Coffee Break"
              value={statusText}
              onChange={(e) => setStatusText(e.target.value)}
            />
          </div>

          <div className="flex flex-col gap-xs">
            <label htmlFor="s-bio" className="font-label text-label-sm text-on-surface-muted">
              Our Space Bio
            </label>
            <Input
              id="s-bio"
              value={bio}
              onChange={(e) => setBio(e.target.value)}
            />
          </div>

          <div className="flex flex-col gap-xs">
            <label htmlFor="s-start" className="font-label text-label-sm text-on-surface-muted">
              Relationship Start Date
            </label>
            <Input
              id="s-start"
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
            />
          </div>

          <Button type="submit" disabled={saving} className="w-full">
            {saving ? 'Saving…' : 'Save Changes'}
          </Button>
        </form>

        {/* System Notifications (Android APK & Chrome PWA) */}
        <section className="bg-surface border border-border rounded-card p-lg flex flex-col gap-md">
          <div className="flex items-center justify-between gap-sm">
            <div className="flex flex-col gap-xs">
              <h2 className="font-title text-title-sm text-on-surface">
                System &amp; Pinned Notifications
              </h2>
              <p className="font-body text-body-sm text-on-surface-muted">
                {isNativeAndroid()
                  ? 'Pin Agape in your Android notification shade & receive instant alerts even when closed.'
                  : 'Receive Android / desktop system notifications even when Agape is closed.'}
              </p>
            </div>
            <span className="font-label text-label-sm px-sm py-xs rounded-full bg-surface-subtle text-on-surface-muted shrink-0">
              {isNativeAndroid()
                ? nativeRunning
                  ? 'Pinned ✅'
                  : 'Off'
                : pushPerm === 'granted'
                  ? 'Enabled ✅'
                  : pushPerm === 'denied'
                    ? 'Blocked'
                    : pushPerm === 'unsupported'
                      ? 'Browser only'
                      : 'Off'}
            </span>
          </div>

          {isNativeAndroid() ? (
            <div className="flex gap-sm">
              <Button
                type="button"
                variant="secondary"
                disabled={pushLoading}
                onClick={handleEnablePush}
                className="flex-1"
              >
                <Bell className="w-4 h-4" strokeWidth={1.75} />
                <span>
                  {pushLoading
                    ? 'Activating…'
                    : nativeRunning
                      ? 'Refresh Pinned Service'
                      : 'Enable & Pin in Shade'}
                </span>
              </Button>
              {nativeRunning && (
                <Button
                  type="button"
                  variant="secondary"
                  disabled={pushLoading}
                  onClick={handleStopNativePush}
                >
                  Unpin
                </Button>
              )}
            </div>
          ) : isWebPushSupported() ? (
            <Button
              type="button"
              variant="secondary"
              disabled={pushLoading}
              onClick={handleEnablePush}
              className="w-full"
            >
              <Bell className="w-4 h-4" strokeWidth={1.75} />
              <span>
                {pushLoading
                  ? 'Enabling…'
                  : pushPerm === 'granted'
                    ? 'Refresh Push Subscription'
                    : 'Enable System Notifications'}
              </span>
            </Button>
          ) : (
            <p className="font-label text-label-sm text-on-surface-muted">
              Open in Chrome (Install App) or update the Android APK to enable system notifications.
            </p>
          )}

          {pushStatus && (
            <p className="font-label text-label-sm text-terracotta-deep">{pushStatus}</p>
          )}
        </section>

        {/* Backup & Export */}
        <section className="bg-surface border border-border rounded-card p-lg flex flex-col gap-md">
          <div className="flex flex-col gap-xs">
            <h2 className="font-title text-title-sm text-on-surface">Backup &amp; Export</h2>
            <p className="font-body text-body-sm text-on-surface-muted">
              Download a full copy of Our Book, letters, wishes, and photo links anytime.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-sm">
            <Button variant="secondary" onClick={() => handleExport('json')}>
              <Download className="w-4 h-4" strokeWidth={1.75} />
              <span>Export JSON</span>
            </Button>
            <Button variant="secondary" onClick={() => handleExport('md')}>
              <Download className="w-4 h-4" strokeWidth={1.75} />
              <span>Export Journal</span>
            </Button>
          </div>

          {exportStatus && (
            <p className="font-label text-label-sm text-terracotta-deep">{exportStatus}</p>
          )}
        </section>

        {/* Sign Out */}
        <Button
          variant="secondary"
          onClick={() => supabase.auth.signOut()}
          className="w-full text-error border-error/30 hover:bg-error/5"
        >
          <LogOut className="w-4 h-4" strokeWidth={1.75} />
          <span>Sign Out</span>
        </Button>
      </main>
    </AppShell>
  )
}

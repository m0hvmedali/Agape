import { useEffect, useState, type FormEvent } from 'react'
import { ArrowLeft, Calendar, Lock, Plus, Sparkles, Upload, X } from 'lucide-react'
import { Link } from 'react-router'
import { AppShell } from '@/components/layout/AppShell'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { useAuth } from '@/features/auth/useAuth'
import { VoiceRecorder } from '@/features/chat/components/VoiceRecorder'
import { useCreateSecret, useSecrets } from '@/features/secrets/useSecrets'
import { optimizeCloudinaryUrl, uploadMediaToCloudinary } from '@/lib/cloudinary'
import { cn } from '@/lib/utils'
import type { SecretMediaType } from '@/types/database'

function formatCountdown(unlockAtIso: string, nowMs: number): string {
  const diff = new Date(unlockAtIso).getTime() - nowMs
  if (diff <= 0) return 'Ready to open'
  const days = Math.floor(diff / (1000 * 60 * 60 * 24))
  const hours = Math.floor((diff / (1000 * 60 * 60)) % 24)
  if (days > 0) return `Unlocks in ${days}d ${hours}h`
  const mins = Math.floor((diff / (1000 * 60)) % 60)
  return `Unlocks in ${hours}h ${mins}m`
}

export function SecretsPage() {
  const { user } = useAuth()
  const { data, isLoading } = useSecrets()
  const createSecret = useCreateSecret()

  const [nowMs, setNowMs] = useState(() => Date.now())
  const [composerOpen, setComposerOpen] = useState(false)
  const [title, setTitle] = useState('')
  const [teaserHint, setTeaserHint] = useState('')
  const [body, setBody] = useState('')
  const [mediaType, setMediaType] = useState<SecretMediaType>('text')
  const [mediaUrl, setMediaUrl] = useState<string | null>(null)
  const [unlockLocal, setUnlockLocal] = useState('')
  const [uploading, setUploading] = useState(false)
  const [recordingAudio, setRecordingAudio] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const timer = setInterval(() => setNowMs(Date.now()), 60_000)
    return () => clearInterval(timer)
  }, [])

  const handleFileUpload = async (file: File | undefined) => {
    if (!file) return
    setUploading(true)
    setError(null)
    try {
      const uploaded = await uploadMediaToCloudinary(file)
      setMediaUrl(uploaded.url)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Upload failed')
    } finally {
      setUploading(false)
    }
  }

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    if (!user) return
    setError(null)

    if (!title.trim() || !unlockLocal) {
      setError('Add a title and unlock date.')
      return
    }
    if (!body.trim() && !mediaUrl) {
      setError('Add a secret message or attach a photo, video, or voice note.')
      return
    }

    await createSecret.mutateAsync({
      authorId: user.id,
      title,
      teaserHint,
      body: body.trim() || null,
      mediaUrl,
      mediaType,
      unlockAt: new Date(unlockLocal).toISOString(),
    })

    setTitle('')
    setTeaserHint('')
    setBody('')
    setMediaUrl(null)
    setMediaType('text')
    setUnlockLocal('')
    setComposerOpen(false)
  }

  const unlockedSecrets = (data?.secrets ?? []).filter(
    (s) => new Date(s.unlock_at).getTime() <= nowMs || s.author_id === user?.id,
  )
  const lockedPartnerSecrets = data?.lockedPartnerSecrets ?? []

  return (
    <AppShell showBottomNav={false}>
      <header className="sticky top-0 z-30 bg-background/95 border-b border-border px-lg py-md flex items-center justify-between gap-sm">
        <div className="flex items-center gap-sm min-w-0">
          <Link
            to="/space"
            aria-label="Back to Our Space"
            className="inline-flex items-center justify-center w-9 h-9 rounded-full text-on-surface hover:bg-surface-subtle shrink-0"
          >
            <ArrowLeft className="w-5 h-5" strokeWidth={1.75} />
          </Link>
          <h1 className="font-headline text-headline-md text-on-surface truncate">
            Secrets &amp; Capsules
          </h1>
        </div>

        <button
          type="button"
          onClick={() => setComposerOpen(true)}
          className="inline-flex items-center gap-xs px-md py-sm rounded-full bg-terracotta-deep text-on-terracotta-deep font-label text-label-md whitespace-nowrap shrink-0 hover:bg-terracotta cursor-pointer"
        >
          <Plus className="w-4 h-4" strokeWidth={2} />
          <span>Seal a Secret</span>
        </button>
      </header>

      <main className="flex-1 px-lg py-lg pb-16 flex flex-col gap-lg">
        {isLoading ? (
          <p className="font-body text-body-sm text-on-surface-muted text-center py-2xl">
            Checking time capsules…
          </p>
        ) : lockedPartnerSecrets.length === 0 && unlockedSecrets.length === 0 ? (
          <div className="book-paper bg-book-page border border-border rounded-card p-2xl text-center flex flex-col items-center gap-sm">
            <Lock className="w-6 h-6 text-terracotta-deep" strokeWidth={1.75} />
            <h2 className="font-editorial text-editorial-lg text-on-surface">No Time Capsules Yet</h2>
            <p className="font-body text-body-sm text-on-surface-muted">
              Seal a note, photo, video, or voice capsule that stays locked on the server until its future date.
            </p>
          </div>
        ) : (
          <>
            {/* Locked Partner Capsules (Metadata only via get_locked_secrets_metadata RPC) */}
            {lockedPartnerSecrets.map((capsule) => (
              <article
                key={capsule.id}
                className="relative bg-surface border border-border rounded-card p-lg overflow-hidden flex flex-col gap-sm"
              >
                <div className="flex items-center justify-between gap-sm relative z-10">
                  <span className="font-title text-title-sm text-on-surface">{capsule.title}</span>
                  <span className="px-sm py-0.5 rounded-full bg-terracotta-tint text-terracotta-deep border border-terracotta/25 font-label text-label-sm tabular-nums">
                    {formatCountdown(capsule.unlock_at, nowMs)}
                  </span>
                </div>

                <p aria-hidden="true" className="font-body text-body-sm text-on-surface-muted blur-[4px] select-none">
                  A hidden time capsule waiting patiently for its unlock date to arrive.
                </p>

                <div className="bg-surface/80 backdrop-blur-[2px] rounded-md p-md border border-dashed border-terracotta/30 flex items-center gap-sm">
                  <span className="w-8 h-8 rounded-full bg-terracotta-tint text-terracotta-deep flex items-center justify-center shrink-0">
                    <Lock className="w-4 h-4" strokeWidth={1.75} />
                  </span>
                  <div className="flex flex-col min-w-0">
                    <span className="font-label text-label-md text-on-surface">
                      Sealed until {new Date(capsule.unlock_at).toLocaleDateString()}
                    </span>
                    {capsule.teaser_hint && (
                      <span className="font-script text-script-sm text-terracotta-deep truncate">
                        Hint: {capsule.teaser_hint}
                      </span>
                    )}
                  </div>
                </div>
              </article>
            ))}

            {/* Unlocked Capsules & Author's Own Capsules */}
            {unlockedSecrets.map((secret) => {
              const isStillLockedForPartner = new Date(secret.unlock_at).getTime() > nowMs
              return (
                <article
                  key={secret.id}
                  className="book-paper bg-book-page border border-border rounded-card p-lg flex flex-col gap-md"
                >
                  <div className="flex items-start justify-between gap-sm">
                    <div className="flex flex-col gap-0.5">
                      <span className="font-label text-label-sm text-terracotta-deep uppercase tracking-wider tabular-nums">
                        {isStillLockedForPartner
                          ? `Your Sealed Capsule · ${formatCountdown(secret.unlock_at, nowMs)}`
                          : `Unlocked · ${new Date(secret.unlock_at).toLocaleDateString()}`}
                      </span>
                      <h2 className="font-editorial text-editorial-lg text-on-surface">
                        {secret.title}
                      </h2>
                    </div>
                    <Sparkles className="w-4 h-4 text-terracotta shrink-0 mt-1" strokeWidth={1.75} />
                  </div>

                  {secret.media_url && secret.media_type === 'photo' && (
                    <div className="rounded-md overflow-hidden border border-border">
                      <img
                        src={optimizeCloudinaryUrl(secret.media_url, 800)}
                        alt={secret.title}
                        className="w-full h-auto object-cover"
                      />
                    </div>
                  )}

                  {secret.media_url && secret.media_type === 'video' && (
                    <video
                      src={secret.media_url}
                      controls
                      playsInline
                      className="w-full rounded-md border border-border"
                    />
                  )}

                  {secret.media_url && secret.media_type === 'audio' && (
                    <audio src={secret.media_url} controls className="w-full" />
                  )}

                  {secret.body && (
                    <p className="font-body text-body-md text-on-surface whitespace-pre-line text-pretty">
                      {secret.body}
                    </p>
                  )}
                </article>
              )
            })}
          </>
        )}
      </main>

      {/* Seal a Secret Modal */}
      {composerOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Seal a Secret"
          className="fixed inset-0 z-50 bg-on-surface/40 flex justify-center"
        >
          <div className="w-full max-w-[448px] bg-background rounded-t-lg border-t border-x border-border mt-lg flex flex-col overflow-hidden">
            <header className="px-lg pt-sm pb-md border-b border-border flex items-center justify-between">
              <h2 className="font-headline text-headline-md text-on-surface">Seal a Secret</h2>
              <button
                type="button"
                onClick={() => setComposerOpen(false)}
                aria-label="Close"
                className="w-9 h-9 rounded-full bg-surface border border-border flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" strokeWidth={1.75} />
              </button>
            </header>

            <form onSubmit={handleSubmit} className="flex-1 px-lg py-lg flex flex-col gap-md overflow-y-auto">
              <div className="grid grid-cols-4 gap-xs">
                {(['text', 'photo', 'video', 'audio'] as const).map((type) => (
                  <button
                    key={type}
                    type="button"
                    onClick={() => {
                      setMediaType(type)
                      setMediaUrl(null)
                    }}
                    className={cn(
                      'py-xs rounded-full font-label text-label-sm capitalize border cursor-pointer',
                      mediaType === type
                        ? 'bg-terracotta-deep text-on-terracotta-deep border-terracotta-deep'
                        : 'bg-surface text-on-surface-muted border-border',
                    )}
                  >
                    {type}
                  </button>
                ))}
              </div>

              <Input
                placeholder="Capsule title…"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                required
              />
              <Input
                placeholder="Optional teaser hint…"
                value={teaserHint}
                onChange={(e) => setTeaserHint(e.target.value)}
              />

              {(mediaType === 'photo' || mediaType === 'video') && (
                <label className="bg-surface border border-dashed border-terracotta/40 rounded-card p-lg flex flex-col items-center gap-xs cursor-pointer">
                  <Upload className="w-5 h-5 text-terracotta-deep" strokeWidth={1.75} />
                  <span className="font-label text-label-sm text-terracotta-deep">
                    {uploading ? 'Uploading…' : mediaUrl ? 'Media attached ✓' : `Upload ${mediaType}`}
                  </span>
                  <input
                    type="file"
                    accept={mediaType === 'photo' ? 'image/*' : 'video/*'}
                    className="hidden"
                    onChange={(e) => void handleFileUpload(e.target.files?.[0])}
                  />
                </label>
              )}

              {mediaType === 'audio' && (
                <div className="flex flex-col gap-xs">
                  {recordingAudio ? (
                    <VoiceRecorder
                      onCancel={() => setRecordingAudio(false)}
                      onSendVoice={async (url) => {
                        setMediaUrl(url)
                        setRecordingAudio(false)
                      }}
                    />
                  ) : (
                    <Button variant="secondary" onClick={() => setRecordingAudio(true)}>
                      {mediaUrl ? 'Voice note attached ✓ (Re-record)' : 'Record Secret Voice Note'}
                    </Button>
                  )}
                </div>
              )}

              <textarea
                rows={4}
                value={body}
                onChange={(e) => setBody(e.target.value)}
                placeholder={
                  mediaType === 'text'
                    ? 'Write your secret message…'
                    : 'Optional note to accompany your media…'
                }
                className="w-full rounded-card bg-book-page border border-border px-lg py-md font-body text-body-md text-on-surface resize-none focus:outline-none focus:border-terracotta"
              />

              <div className="bg-surface border border-border rounded-card p-md flex items-center gap-sm">
                <Calendar className="w-4 h-4 text-terracotta-deep shrink-0" strokeWidth={1.75} />
                <input
                  type="datetime-local"
                  required
                  value={unlockLocal}
                  onChange={(e) => setUnlockLocal(e.target.value)}
                  className="w-full bg-transparent font-body text-body-sm text-on-surface focus:outline-none"
                />
              </div>

              {error && <p className="font-body text-body-sm text-error">{error}</p>}

              <Button type="submit" disabled={createSecret.isPending || uploading} className="w-full">
                {createSecret.isPending ? 'Sealing Capsule…' : 'Seal Time Capsule'}
              </Button>
            </form>
          </div>
        </div>
      )}
    </AppShell>
  )
}

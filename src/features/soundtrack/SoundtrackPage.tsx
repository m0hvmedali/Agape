import { useRef, useState, type FormEvent } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { ArrowLeft, ExternalLink, Music, Plus, Upload, X } from 'lucide-react'
import { Link } from 'react-router'
import { AppShell } from '@/components/layout/AppShell'
import { SongCassetteCard } from '@/components/shared/SongCassetteCard'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { useAuth } from '@/features/auth/useAuth'
import { useDays } from '@/features/days/useDays'
import { uploadMediaToCloudinary } from '@/lib/cloudinary'
import { notifyPartner } from '@/lib/notifyPartner'
import { supabase } from '@/lib/supabase'
import type { SoundtrackSong } from '@/types/database'

export function SoundtrackPage() {
  const { user } = useAuth()
  const { data: days = [] } = useDays()
  const queryClient = useQueryClient()

  const [composerOpen, setComposerOpen] = useState(false)
  const [title, setTitle] = useState('')
  const [artist, setArtist] = useState('')
  const [previewUrl, setPreviewUrl] = useState('')
  const [externalUrl, setExternalUrl] = useState('')
  const [moodTag, setMoodTag] = useState('Cozy')
  const [dayId, setDayId] = useState('')
  const [note, setNote] = useState('')
  const [audioFile, setAudioFile] = useState<File | null>(null)
  const [uploadError, setUploadError] = useState<string | null>(null)
  const audioInputRef = useRef<HTMLInputElement | null>(null)

  const { data: songs = [], isLoading } = useQuery({
    queryKey: ['soundtrack-songs'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('soundtrack_songs')
        .select('*')
        .order('created_at', { ascending: false })
      if (error) throw error
      return (data ?? []) as SoundtrackSong[]
    },
  })

  const closeModal = () => {
    setComposerOpen(false)
    setAudioFile(null)
    setUploadError(null)
    if (audioInputRef.current) audioInputRef.current.value = ''
  }

  const createSong = useMutation({
    mutationFn: async () => {
      if (!user) return
      setUploadError(null)

      let resolvedPreviewUrl = previewUrl.trim() || null
      if (audioFile) {
        const uploaded = await uploadMediaToCloudinary(audioFile)
        resolvedPreviewUrl = uploaded.url
      }

      const { error } = await supabase.from('soundtrack_songs').insert({
        author_id: user.id,
        day_id: dayId || null,
        title: title.trim(),
        artist: artist.trim(),
        preview_url: resolvedPreviewUrl,
        external_url: externalUrl.trim() || null,
        mood_tag: moodTag.trim() || null,
        note: note.trim() || null,
      })
      if (error) throw error
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['soundtrack-songs'] })
      notifyPartner({ eventType: 'song', title: `${title.trim()} · ${artist.trim()}` })
      setTitle('')
      setArtist('')
      setPreviewUrl('')
      setExternalUrl('')
      setDayId('')
      setNote('')
      setAudioFile(null)
      setUploadError(null)
      if (audioInputRef.current) audioInputRef.current.value = ''
      setComposerOpen(false)
    },
    onError: (err) => {
      setUploadError(err instanceof Error ? err.message : 'Could not upload audio file')
    },
  })

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault()
    if (!title.trim() || !artist.trim()) return
    createSong.mutate()
  }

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
            Our Soundtrack
          </h1>
        </div>

        <button
          type="button"
          onClick={() => setComposerOpen(true)}
          className="inline-flex items-center gap-xs px-md py-sm rounded-full bg-terracotta-deep text-on-terracotta-deep font-label text-label-md whitespace-nowrap shrink-0 hover:bg-terracotta cursor-pointer"
        >
          <Plus className="w-4 h-4" strokeWidth={2} />
          <span>Add Song</span>
        </button>
      </header>

      <main className="flex-1 px-lg py-lg pb-16 flex flex-col gap-md">
        {isLoading ? (
          <p className="font-body text-body-sm text-on-surface-muted text-center py-2xl">
            Loading soundtrack…
          </p>
        ) : songs.length === 0 ? (
          <div className="bg-surface border border-border rounded-card p-2xl text-center flex flex-col items-center gap-sm">
            <Music className="w-6 h-6 text-terracotta-deep" strokeWidth={1.75} />
            <p className="font-title text-title-sm text-on-surface">Our Shared Playlist</p>
            <p className="font-body text-body-sm text-on-surface-muted">
              Add songs that remind you of each other, or link them to a specific day in Our Book.
            </p>
          </div>
        ) : (
          songs.map((song) => (
            <article
              key={song.id}
              className="bg-surface border border-border rounded-card p-md flex flex-col gap-sm"
            >
              <SongCassetteCard
                title={song.title}
                artist={song.artist}
                previewUrl={song.preview_url}
                label={song.mood_tag || 'Our Soundtrack'}
                className="border-0 shadow-none px-0 py-0"
              />

              {song.note && (
                <p className="font-script text-script-md text-on-surface-muted px-xs">
                  “{song.note}”
                </p>
              )}

              <div className="flex items-center justify-between gap-sm pt-xs border-t border-border">
                {song.day_id ? (
                  <Link
                    to={`/days/${song.day_id}`}
                    className="font-label text-label-sm text-terracotta-deep hover:underline"
                  >
                    Open linked memory
                  </Link>
                ) : (
                  <span className="font-label text-label-sm text-on-surface-muted tabular-nums">
                    {song.created_at.slice(0, 10)}
                  </span>
                )}

                {song.external_url && (
                  <a
                    href={song.external_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-xs font-label text-label-sm text-terracotta-deep hover:underline"
                  >
                    <span>Listen</span>
                    <ExternalLink className="w-3 h-3" strokeWidth={1.75} />
                  </a>
                )}
              </div>
            </article>
          ))
        )}
      </main>

      {composerOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Add Song"
          className="fixed inset-0 z-50 bg-on-surface/40 flex justify-center"
        >
          <div className="w-full max-w-[390px] bg-background rounded-t-lg border-t border-x border-border mt-lg flex flex-col overflow-hidden">
            <header className="px-lg pt-sm pb-md border-b border-border flex items-center justify-between">
              <h2 className="font-headline text-headline-md text-on-surface">Add to Soundtrack</h2>
              <button
                type="button"
                onClick={closeModal}
                className="w-9 h-9 rounded-full bg-surface border border-border flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" strokeWidth={1.75} />
              </button>
            </header>

            <form onSubmit={handleSubmit} className="p-lg flex flex-col gap-md overflow-y-auto">
              <Input
                placeholder="Song title"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                required
              />
              <Input
                placeholder="Artist"
                value={artist}
                onChange={(e) => setArtist(e.target.value)}
                required
              />
              <Input
                placeholder="Mood tag (e.g. Cozy, Late Night)"
                value={moodTag}
                onChange={(e) => setMoodTag(e.target.value)}
              />
              <input
                ref={audioInputRef}
                type="file"
                accept="audio/*,.mp3,.m4a,.wav,.ogg,.aac,.flac"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0] ?? null
                  setAudioFile(file)
                  setUploadError(null)
                  if (file && !title.trim()) {
                    setTitle(file.name.replace(/\.[^/.]+$/, ''))
                  }
                }}
              />

              {audioFile ? (
                <div className="rounded-card border border-terracotta/40 bg-terracotta-tint/40 px-md py-sm flex items-center justify-between gap-sm">
                  <div className="flex items-center gap-sm min-w-0">
                    <Music className="w-4 h-4 text-terracotta-deep shrink-0" strokeWidth={1.75} />
                    <div className="flex flex-col min-w-0">
                      <span className="font-body text-body-sm text-on-surface truncate">
                        {audioFile.name}
                      </span>
                      <span className="font-label text-label-sm text-on-surface-muted tabular-nums">
                        {(audioFile.size / (1024 * 1024)).toFixed(2)} MB
                      </span>
                    </div>
                  </div>
                  <button
                    type="button"
                    aria-label="Remove audio file"
                    onClick={() => {
                      setAudioFile(null)
                      if (audioInputRef.current) audioInputRef.current.value = ''
                    }}
                    className="w-7 h-7 rounded-full bg-surface border border-border flex items-center justify-center shrink-0 cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" strokeWidth={1.75} />
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => audioInputRef.current?.click()}
                  className="w-full rounded-card border border-dashed border-terracotta/45 bg-terracotta-tint/40 hover:bg-terracotta-tint px-md py-md flex items-center justify-center gap-sm text-terracotta-deep font-label text-label-md transition-colors duration-150 cursor-pointer"
                >
                  <Upload className="w-4 h-4" strokeWidth={1.75} />
                  <span>Upload music file (.mp3, .m4a, .wav)</span>
                </button>
              )}

              <Input
                placeholder="Or paste audio URL (optional)"
                value={previewUrl}
                onChange={(e) => setPreviewUrl(e.target.value)}
                disabled={Boolean(audioFile)}
              />
              <Input
                placeholder="Spotify / Apple Music link (optional)"
                value={externalUrl}
                onChange={(e) => setExternalUrl(e.target.value)}
              />
              <select
                value={dayId}
                onChange={(e) => setDayId(e.target.value)}
                className="w-full rounded-card bg-surface border border-border px-lg py-md font-body text-body-sm text-on-surface"
              >
                <option value="">Standalone song (not linked to a day)</option>
                {days.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.memory_date} · {d.title}
                  </option>
                ))}
              </select>
              <Input
                placeholder="Short note (optional)"
                value={note}
                onChange={(e) => setNote(e.target.value)}
              />

              {uploadError && (
                <p role="alert" className="font-body text-body-sm text-error">
                  {uploadError}
                </p>
              )}

              <Button type="submit" disabled={createSong.isPending} className="w-full">
                {createSong.isPending ? 'Uploading & Saving…' : 'Save Song'}
              </Button>
            </form>
          </div>
        </div>
      )}
    </AppShell>
  )
}

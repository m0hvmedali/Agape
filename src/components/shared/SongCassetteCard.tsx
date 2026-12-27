import { useEffect, useRef } from 'react'
import { Pause, Play } from 'lucide-react'
import { cn } from '@/lib/utils'
import { useUiStore } from '@/stores/useUiStore'

interface SongCassetteCardProps {
  title: string
  artist: string | null
  previewUrl?: string | null
  label?: string
  className?: string
}

export function SongCassetteCard({
  title,
  artist,
  previewUrl,
  label = 'Song of the Day',
  className,
}: SongCassetteCardProps) {
  const { activeAudioUrl, setActiveAudioUrl } = useUiStore()
  const streamKey = previewUrl || `song:${title}:${artist ?? ''}`
  const playing = activeAudioUrl === streamKey
  const audioRef = useRef<HTMLAudioElement | null>(null)

  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.pause()
      audioRef.current = null
    }
  }, [previewUrl])

  useEffect(() => {
    if (!previewUrl) return
    if (playing) {
      if (!audioRef.current) {
        audioRef.current = new Audio(previewUrl)
        audioRef.current.onended = () => setActiveAudioUrl(null)
      }
      void audioRef.current.play().catch(() => setActiveAudioUrl(null))
    } else if (audioRef.current) {
      audioRef.current.pause()
    }
  }, [playing, previewUrl, setActiveAudioUrl])

  useEffect(() => {
    return () => {
      if (audioRef.current) {
        audioRef.current.pause()
        audioRef.current = null
      }
    }
  }, [])

  const handleToggle = () => {
    setActiveAudioUrl(playing ? null : streamKey)
  }

  return (
    <section
      aria-label={label}
      className={cn(
        'bg-surface border border-border rounded-md px-md py-sm shadow-sm flex items-center justify-between gap-md',
        className,
      )}
    >
      <div className="flex items-center gap-sm min-w-0">
        <button
          type="button"
          disabled={!previewUrl}
          onClick={handleToggle}
          aria-label={playing ? `Pause ${title}` : `Play ${title}`}
          aria-pressed={playing}
          className={cn(
            'w-8 h-8 rounded-full bg-terracotta-tint text-terracotta-deep border border-terracotta/25 flex items-center justify-center shrink-0 transition-transform duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-terracotta',
            previewUrl ? 'active:scale-95 cursor-pointer' : 'opacity-50 cursor-not-allowed',
          )}
        >
          {playing ? (
            <Pause className="w-3.5 h-3.5 fill-terracotta-deep" strokeWidth={1.75} />
          ) : (
            <Play className="w-3.5 h-3.5 fill-terracotta-deep ml-0.5" strokeWidth={1.75} />
          )}
        </button>

        <div className="flex flex-col min-w-0">
          <span className="font-label text-label-sm text-on-surface-muted">{label}</span>
          <span className="font-body text-body-sm text-on-surface truncate">
            {title}
            {artist ? ` · ${artist}` : ''}
          </span>
        </div>
      </div>

      {/* Mini Waveform */}
      <div className="flex items-center gap-0.5 h-5 shrink-0" aria-hidden="true">
        <span className={cn('w-0.5 h-2 rounded-full', playing ? 'bg-terracotta animate-pulse' : 'bg-terracotta')} />
        <span className={cn('w-0.5 h-4 rounded-full', playing ? 'bg-terracotta animate-pulse' : 'bg-terracotta')} />
        <span className={cn('w-0.5 h-3 rounded-full', playing ? 'bg-terracotta animate-pulse' : 'bg-terracotta')} />
        <span className={cn('w-0.5 h-5 rounded-full', playing ? 'bg-terracotta animate-pulse' : 'bg-terracotta')} />
        <span className="w-0.5 h-2.5 rounded-full bg-on-surface-muted/40" />
        <span className="w-0.5 h-3.5 rounded-full bg-on-surface-muted/40" />
      </div>
    </section>
  )
}

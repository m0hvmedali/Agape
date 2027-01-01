import { useEffect, useMemo, useRef, useState } from 'react'
import {
  CalendarRange,
  ChevronDown,
  ChevronUp,
  Download,
  FileText,
  Heart,
  MapPin,
  MessageSquare,
  Play,
  Plus,
  Volume2,
  VolumeX,
} from 'lucide-react'
import { Link } from 'react-router'
import { AppShell } from '@/components/layout/AppShell'
import { useAuth } from '@/features/auth/useAuth'
import { useDays, useProfiles, type DayWithMedia } from '@/features/days/useDays'
import { useFeedMetadata, useToggleReaction } from '@/features/feed/useFeed'
import { cn } from '@/lib/utils'
import { useUiStore } from '@/stores/useUiStore'
import type { MediaItem, Profile } from '@/types/database'

interface ReelSlideProps {
  media: MediaItem
  day: DayWithMedia
  author?: Profile
  muted: boolean
  isLiked: boolean
  onToggleLike: () => void
}

function ReelSlide({ media, day, author, muted, isLiked, onToggleLike }: ReelSlideProps) {
  const containerRef = useRef<HTMLElement | null>(null)
  const videoRef = useRef<HTMLVideoElement | null>(null)
  const [isPlaying, setIsPlaying] = useState(false)
  const [progress, setProgress] = useState(0)
  const [showCaption, setShowCaption] = useState(false)
  const captionText = (media.caption || day.caption || day.title || '').trim()

  useEffect(() => {
    if (videoRef.current) {
      videoRef.current.muted = muted
    }
  }, [muted])

  useEffect(() => {
    const el = containerRef.current
    const vid = videoRef.current
    if (!el || !vid) return

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting && entry.intersectionRatio >= 0.65) {
            void vid
              .play()
              .then(() => setIsPlaying(true))
              .catch(() => setIsPlaying(false))
          } else {
            vid.pause()
            vid.currentTime = 0
            setIsPlaying(false)
            setProgress(0)
          }
        }
      },
      { threshold: [0.25, 0.65] },
    )

    observer.observe(el)
    return () => {
      observer.disconnect()
      vid.pause()
    }
  }, [])

  const handleTogglePlay = () => {
    const vid = videoRef.current
    if (!vid) return
    if (vid.paused) {
      void vid
        .play()
        .then(() => setIsPlaying(true))
        .catch(() => setIsPlaying(false))
    } else {
      vid.pause()
      setIsPlaying(false)
    }
  }

  return (
    <section
      ref={containerRef}
      className="relative h-dvh w-full snap-start flex flex-col justify-end overflow-hidden pb-[74px]"
    >
      <video
        ref={videoRef}
        src={media.url}
        poster={media.thumbnail_url ?? undefined}
        muted={muted}
        loop
        playsInline
        onClick={handleTogglePlay}
        onTimeUpdate={(e) => {
          const v = e.currentTarget
          if (v.duration > 0) {
            setProgress((v.currentTime / v.duration) * 100)
          }
        }}
        className="absolute inset-0 w-full h-full object-cover z-0 cursor-pointer"
      />

      {!isPlaying && (
        <button
          type="button"
          onClick={handleTogglePlay}
          aria-label="Play video"
          className="absolute inset-0 z-10 flex items-center justify-center bg-on-surface/15 cursor-pointer"
        >
          <span className="w-14 h-14 rounded-full bg-on-surface/65 border border-surface/30 text-surface flex items-center justify-center">
            <Play className="w-6 h-6 fill-surface ml-0.5" strokeWidth={1.75} />
          </span>
        </button>
      )}

      <div className="absolute inset-x-0 bottom-0 h-64 bg-gradient-to-t from-on-surface/90 via-on-surface/45 to-transparent pointer-events-none z-10" />

      {/* Right Floating Action Stack */}
      <aside className="relative z-20 self-end px-lg pb-md flex flex-col items-center gap-lg">
        <button
          type="button"
          onClick={onToggleLike}
          aria-label="Like reel"
          className="w-11 h-11 rounded-full bg-on-surface/45 border border-surface/20 flex items-center justify-center text-surface cursor-pointer"
        >
          <Heart
            className={cn('w-5 h-5', isLiked && 'fill-terracotta text-terracotta')}
            strokeWidth={1.75}
          />
        </button>

        <Link
          to={`/days/${day.id}`}
          aria-label="Open memory details"
          className="w-11 h-11 rounded-full bg-on-surface/45 border border-surface/20 flex items-center justify-center text-surface"
        >
          <MessageSquare className="w-5 h-5" strokeWidth={1.75} />
        </Link>

        <Link
          to="/map"
          aria-label="View filming location on map"
          className="w-11 h-11 rounded-full bg-on-surface/45 border border-surface/20 flex items-center justify-center text-surface"
        >
          <MapPin className="w-5 h-5 text-terracotta" strokeWidth={1.75} />
        </Link>

        <a
          href={media.url}
          target="_blank"
          rel="noopener noreferrer"
          aria-label="Save reel"
          className="w-11 h-11 rounded-full bg-on-surface/45 border border-surface/20 flex items-center justify-center text-surface"
        >
          <Download className="w-5 h-5" strokeWidth={1.75} />
        </a>
      </aside>

      {/* Metadata & Caption Overlay */}
      <div className="relative z-20 px-lg pb-lg pr-20 flex flex-col gap-sm pointer-events-none">
        <div className="flex items-center gap-md">
          <div className="w-9 h-9 rounded-full overflow-hidden border border-surface/40 bg-on-surface shrink-0 flex items-center justify-center">
            {author?.avatar_url ? (
              <img
                src={author.avatar_url}
                alt={author.display_name}
                className="w-full h-full object-cover"
              />
            ) : (
              <span className="font-label text-label-sm text-surface">
                {(author?.display_name ?? 'A')[0]}
              </span>
            )}
          </div>
          <div className="flex flex-col min-w-0">
            <div className="flex items-center gap-xs">
              <span className="font-title text-title-sm text-surface">
                {author?.display_name ?? 'Partner'}
              </span>
              <span className="text-surface/70 text-label-sm">·</span>
              <span className="font-label text-label-sm text-surface/80 tabular-nums">
                {day.memory_date}
              </span>
            </div>
            {day.location_name && (
              <div className="flex items-center gap-xs min-w-0">
                <MapPin className="w-3.5 h-3.5 text-terracotta shrink-0" strokeWidth={1.75} />
                <span className="font-label text-label-md text-surface/85 truncate">
                  {day.location_name}
                </span>
              </div>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-sm pointer-events-auto">
          <span className="inline-flex items-center px-md py-xs rounded-full bg-terracotta-tint text-on-terracotta-tint font-label text-label-sm whitespace-nowrap">
            {day.vibe}
          </span>

          {captionText && (
            <button
              type="button"
              onClick={() => setShowCaption((prev) => !prev)}
              aria-expanded={showCaption}
              className="inline-flex items-center gap-xs px-md py-xs rounded-full bg-on-surface/70 border border-surface/25 text-surface font-label text-label-sm whitespace-nowrap backdrop-blur-xs cursor-pointer"
            >
              <FileText className="w-3.5 h-3.5" strokeWidth={1.75} />
              <span>{showCaption ? 'إخفاء الكلام' : 'إظهار الكلام'}</span>
              {showCaption ? (
                <ChevronDown className="w-3.5 h-3.5" strokeWidth={2} />
              ) : (
                <ChevronUp className="w-3.5 h-3.5" strokeWidth={2} />
              )}
            </button>
          )}
        </div>

        {showCaption && captionText && (
          <div className="max-h-[45dvh] overflow-y-auto rounded-card bg-on-surface/75 backdrop-blur-xs border border-surface/15 px-md py-sm pointer-events-auto">
            <p dir="auto" className="font-body text-body-md text-surface text-pretty whitespace-pre-line">
              {captionText}
            </p>
          </div>
        )}
      </div>

      {/* Live Playback Progress Bar */}
      <div className="relative z-20 w-full h-0.5 bg-surface/25">
        <div
          className="h-full bg-terracotta transition-[width] duration-100"
          style={{ width: `${progress}%` }}
        />
      </div>
    </section>
  )
}

export function ReelsPlayerPage() {
  const { user } = useAuth()
  const { data: days = [] } = useDays()
  const { data: profiles = [] } = useProfiles()
  const { data: meta } = useFeedMetadata()
  const toggleReaction = useToggleReaction()
  const openComposer = useUiStore((s) => s.openComposer)

  const [muted, setMuted] = useState(false)
  const [sortOldest, setSortOldest] = useState(false)

  const reels = useMemo(() => {
    const items = days.flatMap((d) =>
      d.media
        .filter((m) => m.media_type === 'video')
        .map((m) => ({
          media: m,
          day: d,
          author: profiles.find((p) => p.id === m.author_id),
        })),
    )
    return sortOldest ? [...items].reverse() : items
  }, [days, profiles, sortOldest])

  const reactions = meta?.reactions ?? []

  return (
    <AppShell navVariant="dark" className="bg-on-surface text-surface overflow-hidden">
      {/* Top Overlay App Bar */}
      <header className="fixed top-0 inset-x-0 z-30 max-w-[448px] mx-auto px-lg pt-lg pb-md flex items-center justify-between gap-sm bg-gradient-to-b from-on-surface/80 via-on-surface/35 to-transparent">
        <h1 className="font-headline text-headline-md text-surface tracking-tight shrink-0">
          Feed
        </h1>

        <div
          role="tablist"
          aria-label="Feed mode"
          className="inline-flex items-center p-xs rounded-full bg-on-surface/50 border border-surface/20"
        >
          <Link
            to="/feed"
            role="tab"
            aria-selected="false"
            className="px-md py-xs rounded-full text-surface/80 hover:text-surface transition-colors duration-150"
          >
            <span className="font-label text-label-sm whitespace-nowrap">Posts</span>
          </Link>
          <Link
            to="/reels"
            role="tab"
            aria-selected="true"
            className="px-md py-xs rounded-full bg-surface text-on-surface shadow-sm"
          >
            <span className="font-label text-label-sm whitespace-nowrap">Reels</span>
          </Link>
        </div>

        <div className="flex items-center gap-xs shrink-0">
          <button
            type="button"
            onClick={() => setMuted((m) => !m)}
            aria-label={muted ? 'Unmute video audio' : 'Mute video audio'}
            className="inline-flex items-center justify-center w-9 h-9 rounded-full bg-on-surface/40 border border-surface/20 text-surface hover:bg-on-surface/60 cursor-pointer"
          >
            {muted ? (
              <VolumeX className="w-4 h-4" strokeWidth={1.75} />
            ) : (
              <Volume2 className="w-4 h-4" strokeWidth={1.75} />
            )}
          </button>

          <button
            type="button"
            onClick={() => setSortOldest((s) => !s)}
            aria-label="Toggle date order"
            className="inline-flex items-center justify-center w-9 h-9 rounded-full bg-on-surface/40 border border-surface/20 text-surface hover:bg-on-surface/60 cursor-pointer"
          >
            <CalendarRange className="w-4 h-4" strokeWidth={1.75} />
          </button>
        </div>
      </header>

      {/* Vertical 9:16 Snap-Scroll Feed */}
      {reels.length === 0 ? (
        <main className="flex-1 flex flex-col items-center justify-center text-center px-xl gap-md pb-24">
          <h2 className="font-editorial text-editorial-lg text-surface">No reels yet</h2>
          <p className="font-body text-body-sm text-surface/75 max-w-[260px]">
            Upload a short sunset clip or cozy moment to watch it in our private reels stream.
          </p>
          <button
            type="button"
            onClick={() => openComposer('Reel')}
            className="inline-flex items-center gap-xs px-lg py-sm rounded-full bg-terracotta-deep text-on-terracotta-deep font-label text-label-md cursor-pointer"
          >
            <Plus className="w-4 h-4" strokeWidth={2} />
            <span>Upload a Reel</span>
          </button>
        </main>
      ) : (
        <div className="h-dvh snap-y snap-mandatory overflow-y-scroll no-scrollbar">
          {reels.map(({ media, day, author }) => {
            const isLiked = Boolean(
              user &&
                reactions.some(
                  (r) =>
                    r.target_type === 'media' && r.target_id === media.id && r.user_id === user.id,
                ),
            )
            return (
              <ReelSlide
                key={media.id}
                media={media}
                day={day}
                author={author}
                muted={muted}
                isLiked={isLiked}
                onToggleLike={() => {
                  if (!user) return
                  toggleReaction.mutate({
                    targetType: 'media',
                    targetId: media.id,
                    userId: user.id,
                    alreadyLiked: isLiked,
                    targetLabel: `فيديو "${day.title}"`,
                  })
                }}
              />
            )
          })}
        </div>
      )}
    </AppShell>
  )
}

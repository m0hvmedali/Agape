import { useEffect, useMemo, useState } from 'react'
import { ArrowRight, Camera, ChevronLeft, ChevronRight, Grid, Image as ImageIcon, MapPin, Stamp } from 'lucide-react'
import { Link } from 'react-router'
import { SongCassetteCard } from '@/components/shared/SongCassetteCard'
import { extractFirstUrl, WebsiteFrameCard } from '@/components/shared/WebsiteFrameCard'
import type { DayWithMedia } from '@/features/days/useDays'
import { useHiddenSurprises, useUnlockHiddenSurprise } from '@/features/stats/useSurprises'
import { optimizeCloudinaryUrl } from '@/lib/cloudinary'
import { cn } from '@/lib/utils'

interface BookSpreadCardProps {
  day: DayWithMedia
  onNextPage: () => void
  hasNextPage: boolean
}

function formatUpperDate(dateStr: string): string {
  const date = new Date(`${dateStr}T12:00:00`)
  const weekday = date.toLocaleDateString('en-US', { weekday: 'short' }).toUpperCase()
  const month = date.toLocaleDateString('en-US', { month: 'short' }).toUpperCase()
  const dayNum = date.getDate()
  const year = date.getFullYear()
  return `${weekday} • ${month} ${dayNum}, ${year}`
}

function isOnThisDay(dateStr: string): boolean {
  const today = new Date()
  const d = new Date(`${dateStr}T12:00:00`)
  return d.getMonth() === today.getMonth() && d.getDate() === today.getDate()
}

export function BookSpreadCard({ day, onNextPage, hasNextPage }: BookSpreadCardProps) {
  const [surpriseOpen, setSurpriseOpen] = useState(false)
  const [photoIndex, setPhotoIndex] = useState(0)
  const [albumView, setAlbumView] = useState<'hero' | 'grid'>('hero')

  const { data: surprises = [] } = useHiddenSurprises()
  const unlockSurprise = useUnlockHiddenSurprise()

  useEffect(() => {
    setPhotoIndex(0)
    setAlbumView('hero')
    setSurpriseOpen(false)
  }, [day.id])

  const photos = useMemo(() => day.media.filter((m) => m.media_type === 'photo'), [day.media])
  const videoCount = useMemo(
    () => day.media.filter((m) => m.media_type === 'video').length,
    [day.media],
  )

  const safePhotoIdx = photos.length > 0 ? Math.min(photoIndex, photos.length - 1) : 0
  const activePhoto = photos[safePhotoIdx]
  const daySurprise = surprises.find((s) => s.day_id === day.id)
  const showOnThisDay = isOnThisDay(day.memory_date)

  const handleWaxSealClick = () => {
    setSurpriseOpen((prev) => !prev)
    if (daySurprise && !daySurprise.is_unlocked) {
      unlockSurprise.mutate(daySurprise.id)
    }
  }

  return (
    <article
      aria-label={`Photo album for ${day.memory_date}`}
      className="book-paper relative bg-book-page border border-border rounded-r-card rounded-l-sm px-lg pt-lg pb-xl flex flex-col gap-md overflow-hidden"
    >
      {/* Tucked "On This Day" Bookmark Ribbon */}
      {showOnThisDay && (
        <div className="absolute top-0 right-5 z-10">
          <div className="bookmark-ribbon bg-terracotta-deep text-on-terracotta-deep px-sm pt-xs pb-md flex flex-col items-center shadow-sm">
            <span className="font-label text-label-sm whitespace-nowrap">On This Day</span>
          </div>
        </div>
      )}

      {/* Album Header */}
      <header className="flex items-start justify-between gap-sm">
        <div className="flex flex-col items-start gap-xs min-w-0">
          <span className="font-label text-label-sm text-on-surface-muted tracking-wider uppercase tabular-nums">
            {formatUpperDate(day.memory_date)}
          </span>
          {day.location_name && (
            <div className="inline-flex items-center gap-xs px-sm py-0.5 rounded-sm bg-surface border border-border text-on-surface-muted max-w-full">
              <MapPin className="w-3 h-3 text-terracotta-deep shrink-0" strokeWidth={1.75} />
              <span className="font-label text-label-sm truncate">{day.location_name}</span>
            </div>
          )}
        </div>

        <div className="flex items-center gap-xs shrink-0">
          <span className="inline-flex items-center gap-1 px-sm py-0.5 rounded-full bg-terracotta-tint text-terracotta-deep border border-terracotta/25 font-label text-label-sm">
            <span className="w-1.5 h-1.5 rounded-full bg-terracotta" aria-hidden="true" />
            {day.vibe}
          </span>
        </div>
      </header>

      {/* Interactive Photo Album Frame */}
      <section aria-label="Day photo album" className="flex flex-col gap-sm">
        <div className="flex items-center justify-between gap-sm">
          <span className="font-label text-label-sm text-on-surface-muted tabular-nums">
            {photos.length === 0 && extractFirstUrl(day.caption)
              ? 'Interactive Website'
              : `${photos.length} ${photos.length === 1 ? 'photo' : 'photos'}${videoCount > 0 ? ` · ${videoCount} ${videoCount === 1 ? 'video' : 'videos'}` : ''}`}
          </span>

          {photos.length > 1 && (
            <button
              type="button"
              onClick={() => setAlbumView((v) => (v === 'hero' ? 'grid' : 'hero'))}
              className="inline-flex items-center gap-xs px-sm py-0.5 rounded-full bg-surface border border-border font-label text-label-sm text-on-surface hover:bg-surface-subtle cursor-pointer"
            >
              {albumView === 'hero' ? (
                <>
                  <Grid className="w-3 h-3 text-terracotta-deep" strokeWidth={1.75} />
                  <span>Album Grid</span>
                </>
              ) : (
                <>
                  <ImageIcon className="w-3 h-3 text-terracotta-deep" strokeWidth={1.75} />
                  <span>Album View</span>
                </>
              )}
            </button>
          )}
        </div>

        {photos.length === 0 ? (
          extractFirstUrl(day.caption) ? (
            <WebsiteFrameCard url={extractFirstUrl(day.caption)!} title={day.title} />
          ) : (
            <div className="aspect-[4/5] w-full rounded-card bg-surface-subtle border border-border flex flex-col items-center justify-center gap-xs text-on-surface-muted">
              <Camera className="w-6 h-6" strokeWidth={1.5} />
              <span className="font-label text-label-sm">No photos in this album yet</span>
            </div>
          )
        ) : albumView === 'grid' ? (
          <div className="grid grid-cols-3 gap-xs max-h-[380px] overflow-y-auto pr-0.5">
            {photos.map((photo, idx) => (
              <button
                key={photo.id}
                type="button"
                onClick={() => {
                  setPhotoIndex(idx)
                  setAlbumView('hero')
                }}
                className={cn(
                  'aspect-square rounded-sm overflow-hidden border bg-surface-subtle cursor-pointer',
                  idx === safePhotoIdx ? 'border-terracotta-deep ring-2 ring-terracotta/40' : 'border-border',
                )}
              >
                <img
                  src={optimizeCloudinaryUrl(photo.thumbnail_url || photo.url, 320)}
                  alt={photo.caption || `${day.title} ${idx + 1}`}
                  className="w-full h-full object-cover"
                />
              </button>
            ))}
          </div>
        ) : (
          <>
            <div className="relative aspect-[4/5] w-full rounded-card overflow-hidden border border-border bg-surface-subtle shadow-sm">
              <img
                src={optimizeCloudinaryUrl(activePhoto.url, 900)}
                alt={activePhoto.caption || day.title}
                className="w-full h-full object-cover"
              />

              {photos.length > 1 && (
                <>
                  <button
                    type="button"
                    aria-label="Previous photo"
                    onClick={() =>
                      setPhotoIndex((i) => (i - 1 + photos.length) % photos.length)
                    }
                    className="absolute left-sm top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-on-surface/55 text-surface flex items-center justify-center hover:bg-on-surface/75 transition-colors cursor-pointer"
                  >
                    <ChevronLeft className="w-4 h-4" strokeWidth={2} />
                  </button>
                  <button
                    type="button"
                    aria-label="Next photo"
                    onClick={() => setPhotoIndex((i) => (i + 1) % photos.length)}
                    className="absolute right-sm top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-on-surface/55 text-surface flex items-center justify-center hover:bg-on-surface/75 transition-colors cursor-pointer"
                  >
                    <ChevronRight className="w-4 h-4" strokeWidth={2} />
                  </button>

                  <span className="absolute bottom-sm right-sm px-sm py-0.5 rounded-full bg-on-surface/75 text-surface font-label text-label-sm tabular-nums">
                    {safePhotoIdx + 1} / {photos.length}
                  </span>
                </>
              )}
            </div>

            {/* Thumbnail Filmstrip */}
            {photos.length > 1 && (
              <div className="flex items-center gap-xs overflow-x-auto no-scrollbar pt-xs">
                {photos.map((photo, idx) => (
                  <button
                    key={photo.id}
                    type="button"
                    onClick={() => setPhotoIndex(idx)}
                    aria-label={`View photo ${idx + 1}`}
                    className={cn(
                      'w-14 h-14 rounded-sm overflow-hidden shrink-0 border transition-all duration-150 cursor-pointer',
                      idx === safePhotoIdx
                        ? 'border-terracotta-deep ring-2 ring-terracotta/40 scale-[1.03]'
                        : 'border-border opacity-75 hover:opacity-100',
                    )}
                  >
                    <img
                      src={optimizeCloudinaryUrl(photo.thumbnail_url || photo.url, 180)}
                      alt=""
                      className="w-full h-full object-cover"
                    />
                  </button>
                ))}
              </div>
            )}
          </>
        )}
      </section>

      {/* Editorial Title & Caption */}
      <section className="flex flex-col gap-xs pt-xs">
        <h1 className="font-editorial text-editorial-lg text-on-surface text-balance">
          {day.title}
        </h1>
        {(activePhoto?.caption || day.caption) && (
          <p className="font-body text-body-md text-on-surface-muted text-pretty">
            {activePhoto?.caption || day.caption}
          </p>
        )}
      </section>

      {/* Song of the Day */}
      {day.song_title && (
        <SongCassetteCard
          title={day.song_title}
          artist={day.song_artist}
          previewUrl={day.song_preview_url}
        />
      )}

      {/* Footer: Quote + Wax Seal + Full Day Link */}
      <footer className="pt-sm border-t border-border/70 flex flex-col gap-md">
        {(day.quote_text || daySurprise) && (
          <div className="flex items-start justify-between gap-md">
            <p className="font-script text-script-md text-on-surface-muted text-pretty">
              {day.quote_text
                ? `“${day.quote_text}”`
                : '“The best days are the quiet ones we didn’t plan.”'}
            </p>

            <button
              type="button"
              onClick={handleWaxSealClick}
              aria-label="Reveal hidden surprise note"
              aria-expanded={surpriseOpen}
              className="w-9 h-9 rounded-full bg-terracotta-deep text-on-terracotta-deep border-2 border-terracotta/50 shadow-sm flex items-center justify-center shrink-0 transition-transform duration-150 hover:scale-105 active:scale-95 cursor-pointer"
            >
              <Stamp className="w-4 h-4" strokeWidth={1.75} />
            </button>
          </div>
        )}

        {surpriseOpen && (
          <div className="bg-terracotta-tint border border-terracotta/25 rounded-sm px-md py-sm">
            <p className="font-script text-script-sm text-terracotta-deep">
              {daySurprise?.secret_message ||
                day.best_moment ||
                day.funny_moment ||
                'A quiet seal tucked inside this page—just for the two of us.'}
            </p>
          </div>
        )}

        <div className="flex items-center justify-between pr-6">
          <Link
            to={`/days/${day.id}`}
            className="inline-flex items-center gap-xs font-label text-label-md text-terracotta-deep hover:underline rounded-sm"
          >
            <span>Open Full Day Details</span>
            <ArrowRight className="w-3.5 h-3.5" strokeWidth={1.75} />
          </Link>
        </div>
      </footer>

      {hasNextPage && (
        <button
          type="button"
          onClick={onNextPage}
          aria-label="Flip to next journal page"
          className="page-curl absolute bottom-0 right-0 z-20 cursor-pointer focus-visible:outline-none"
        />
      )}
    </article>
  )
}

import { useState } from 'react'
import { ExternalLink, MapPin, Music, Pause, Play, Sparkles } from 'lucide-react'
import { cn } from '@/lib/utils'
import type { DayMemory } from '@/types/database'

interface QuickHighlightsBentoProps {
  day: DayMemory
  onRateMyDay: (rating: number) => void
}

export function QuickHighlightsBento({ day, onRateMyDay }: QuickHighlightsBentoProps) {
  const [playingSong, setPlayingSong] = useState(false)
  const [editingRating, setEditingRating] = useState(false)

  const mapsQuery = day.latitude && day.longitude
    ? `https://maps.google.com/?q=${day.latitude},${day.longitude}`
    : day.location_name
      ? `https://maps.google.com/?q=${encodeURIComponent(day.location_name)}`
      : null

  return (
    <section aria-label="Quick Highlights" className="flex flex-col gap-md">
      <h2 className="font-headline text-headline-md text-on-surface">Quick Highlights</h2>

      <div className="grid grid-cols-2 gap-md items-stretch">
        {/* 1. Location Card */}
        <article className="bg-surface border border-border rounded-card p-md flex flex-col justify-between gap-sm h-full">
          <div className="flex flex-col gap-sm">
            <div className="relative h-20 w-full rounded-md overflow-hidden border border-border bg-surface-subtle flex items-center justify-center">
              <div
                className="absolute inset-0 opacity-45"
                style={{
                  backgroundImage:
                    'radial-gradient(circle at 1px 1px, #d5cdc0 1px, transparent 0)',
                  backgroundSize: '12px 12px',
                }}
              />
              <span className="relative w-5 h-5 rounded-full bg-terracotta-deep border-2 border-surface shadow-sm flex items-center justify-center">
                <span className="w-1.5 h-1.5 rounded-full bg-surface" />
              </span>
            </div>
            <div className="flex items-start gap-xs">
              <MapPin className="w-3.5 h-3.5 text-terracotta-deep shrink-0 mt-0.5" strokeWidth={1.75} />
              <span className="font-label text-label-md text-on-surface">
                {day.location_name || 'No location pinned'}
              </span>
            </div>
          </div>

          {mapsQuery ? (
            <a
              href={mapsQuery}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-xs w-full px-sm py-xs rounded-md bg-terracotta-tint text-terracotta-deep border border-terracotta/20 hover:bg-terracotta/15 transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-terracotta"
            >
              <span className="font-label text-label-sm whitespace-nowrap">Open in Google Maps</span>
              <ExternalLink className="w-3 h-3 shrink-0" strokeWidth={1.75} />
            </a>
          ) : (
            <span className="font-label text-label-sm text-on-surface-muted text-center py-xs">
              Unmapped memory
            </span>
          )}
        </article>

        {/* 2. Song of the Day */}
        <article className="bg-surface border border-border rounded-card p-md flex flex-col justify-between gap-sm h-full">
          <div className="flex items-center justify-between gap-xs">
            <span className="font-label text-label-sm text-on-surface-muted uppercase tracking-wider">
              Song of the Day
            </span>
            <Music className="w-3.5 h-3.5 text-terracotta-deep shrink-0" strokeWidth={1.75} />
          </div>

          <div className="flex items-center gap-sm min-w-0">
            <div className="w-11 h-11 rounded-sm border border-border bg-surface-subtle shrink-0 overflow-hidden flex items-center justify-center">
              {day.song_cover_url ? (
                <img
                  src={day.song_cover_url}
                  alt={day.song_title ?? 'Album cover'}
                  className="w-full h-full object-cover"
                />
              ) : (
                <Music className="w-4 h-4 text-on-surface-muted" strokeWidth={1.75} />
              )}
            </div>
            <div className="flex flex-col min-w-0">
              <span className="font-title text-title-sm text-on-surface leading-tight truncate">
                {day.song_title || 'No song added'}
              </span>
              <span className="font-body text-body-sm text-on-surface-muted truncate">
                {day.song_artist || '—'}
              </span>
            </div>
          </div>

          <button
            type="button"
            disabled={!day.song_title}
            onClick={() => setPlayingSong((p) => !p)}
            aria-pressed={playingSong}
            className={cn(
              'inline-flex items-center justify-center gap-xs w-full px-sm py-xs rounded-md border transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-terracotta disabled:opacity-50 cursor-pointer',
              playingSong
                ? 'bg-terracotta-tint border-terracotta/30 text-terracotta-deep'
                : 'bg-surface-subtle text-on-surface border-border hover:bg-border/50',
            )}
          >
            {playingSong ? (
              <Pause className="w-3.5 h-3.5 text-terracotta-deep fill-terracotta-deep shrink-0" strokeWidth={1.75} />
            ) : (
              <Play className="w-3.5 h-3.5 text-terracotta-deep fill-terracotta-deep shrink-0" strokeWidth={1.75} />
            )}
            <span className="font-label text-label-sm">
              {playingSong ? 'Playing Preview' : 'Play Preview'}
            </span>
          </button>
        </article>

        {/* 3. Dual Rating Card */}
        <article className="bg-surface border border-border rounded-card p-md flex flex-col justify-between gap-sm h-full">
          <div className="flex items-center justify-between gap-xs">
            <span className="font-label text-label-sm text-on-surface-muted uppercase tracking-wider">
              Day Rating
            </span>
            <button
              type="button"
              onClick={() => setEditingRating((e) => !e)}
              aria-label="Edit my rating"
              className="text-terracotta-deep hover:opacity-80 cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5" strokeWidth={1.75} />
            </button>
          </div>

          {editingRating ? (
            <div className="flex flex-wrap gap-1 justify-center py-xs">
              {[8, 8.5, 9, 9.5, 10].map((val) => (
                <button
                  key={val}
                  type="button"
                  onClick={() => {
                    onRateMyDay(val)
                    setEditingRating(false)
                  }}
                  className="px-2 py-0.5 rounded-full bg-terracotta-tint text-terracotta-deep border border-terracotta/25 font-label text-label-sm tabular-nums cursor-pointer"
                >
                  {val}
                </button>
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-2 items-center divide-x divide-border py-xs">
              <button
                type="button"
                onClick={() => setEditingRating(true)}
                className="flex flex-col items-center gap-xs pr-xs cursor-pointer"
              >
                <span className="font-label text-label-sm text-on-surface-muted">My Rating</span>
                <span className="font-headline text-headline-md text-on-surface tabular-nums">
                  {day.rating_partner_1 !== null ? `${day.rating_partner_1}/10` : '—'}
                </span>
              </button>
              <div className="flex flex-col items-center gap-xs pl-xs">
                <span className="font-label text-label-sm text-on-surface-muted">Your Rating</span>
                <span className="font-headline text-headline-md text-terracotta-deep tabular-nums">
                  {day.rating_partner_2 !== null ? `${day.rating_partner_2}/10` : '—'}
                </span>
              </div>
            </div>
          )}
        </article>

        {/* 4. Best Moment Card */}
        <article className="bg-surface border border-border rounded-card p-md flex flex-col justify-between gap-sm h-full">
          <span className="font-label text-label-sm text-on-surface-muted uppercase tracking-wider">
            Best Moment
          </span>

          <div className="flex items-stretch gap-sm">
            <span aria-hidden="true" className="w-1 rounded-full bg-terracotta shrink-0" />
            <p className="font-body text-body-sm text-on-surface text-pretty">
              {day.best_moment || day.caption || 'Still adding our favorite highlight.'}
            </p>
          </div>
        </article>
      </div>
    </section>
  )
}

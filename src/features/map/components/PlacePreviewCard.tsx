import { ArrowRight, Feather, X } from 'lucide-react'
import { Link } from 'react-router'
import type { DayWithMedia } from '@/features/days/useDays'
import { optimizeCloudinaryUrl } from '@/lib/cloudinary'

interface PlacePreviewCardProps {
  day: DayWithMedia
  visitCount: number
  onClose?: () => void
}

export function PlacePreviewCard({ day, visitCount, onClose }: PlacePreviewCardProps) {
  const thumbs = day.media.slice(0, 3)

  return (
    <article
      aria-label="Selected place preview"
      className="mx-lg bg-surface border border-border rounded-card p-lg shadow-sm flex flex-col gap-md"
    >
      <header className="flex items-start justify-between gap-sm">
        <div className="flex flex-col min-w-0">
          <h2 className="font-headline text-headline-md text-on-surface truncate">
            {day.location_name || day.title}
          </h2>
          <p className="font-label text-label-md text-on-surface-muted tabular-nums">
            {day.memory_date} · {visitCount} {visitCount === 1 ? 'visit' : 'visits'}
          </p>
        </div>

        <div className="flex items-center gap-xs shrink-0">
          <span className="inline-flex items-center px-md py-xs rounded-full bg-terracotta-tint text-on-terracotta-tint border border-terracotta/20 font-label text-label-sm whitespace-nowrap">
            {day.vibe}
          </span>
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              aria-label="Close place preview"
              className="w-7 h-7 rounded-full bg-background border border-border flex items-center justify-center text-on-surface-muted hover:text-on-surface cursor-pointer"
            >
              <X className="w-3.5 h-3.5" strokeWidth={1.75} />
            </button>
          )}
        </div>
      </header>

      {thumbs.length > 0 && (
        <div className="grid grid-cols-3 gap-xs">
          {thumbs.map((m) => (
            <div
              key={m.id}
              className="aspect-square rounded-sm overflow-hidden bg-surface-subtle border border-border"
            >
              <img
                src={optimizeCloudinaryUrl(m.thumbnail_url || m.url, 300)}
                alt={m.caption || day.title}
                className="w-full h-full object-cover"
              />
            </div>
          ))}
        </div>
      )}

      {day.caption && (
        <div className="bg-background border border-border rounded-sm px-md py-sm flex items-start gap-sm">
          <Feather className="w-3.5 h-3.5 text-terracotta shrink-0 mt-0.5" strokeWidth={1.75} />
          <p className="font-body text-body-sm text-on-surface text-pretty line-clamp-2">
            <span className="text-terracotta-deep">Memory:</span> “{day.caption}”
          </p>
        </div>
      )}

      <Link
        to={`/days/${day.id}`}
        className="w-full inline-flex items-center justify-center gap-xs px-lg py-sm rounded-full bg-terracotta-deep text-on-terracotta-deep font-label text-label-md transition-colors duration-150 hover:bg-terracotta"
      >
        <span>View Full Post</span>
        <ArrowRight className="w-4 h-4" strokeWidth={1.75} />
      </Link>
    </article>
  )
}

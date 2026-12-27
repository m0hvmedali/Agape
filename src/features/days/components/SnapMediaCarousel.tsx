import { Play, Star } from 'lucide-react'
import { optimizeCloudinaryUrl } from '@/lib/cloudinary'
import type { MediaItem } from '@/types/database'

interface SnapMediaCarouselProps {
  media: MediaItem[]
  title: string
}

export function SnapMediaCarousel({ media, title }: SnapMediaCarouselProps) {
  if (media.length === 0) {
    return null
  }

  return (
    <div className="-mx-lg px-lg flex gap-md overflow-x-auto snap-x snap-mandatory no-scrollbar">
      {media.map((item, idx) => (
        <figure
          key={item.id}
          className="snap-start shrink-0 w-[276px] relative rounded-card overflow-hidden border border-border bg-surface-subtle aspect-[4/5]"
        >
          {item.media_type === 'video' ? (
            <>
              <video
                src={item.url}
                poster={item.thumbnail_url ?? undefined}
                controls
                playsInline
                className="w-full h-full object-cover"
              />
              {item.duration_sec !== null && (
                <span className="font-label text-label-sm absolute bottom-md right-md px-sm py-xs rounded-full bg-on-surface/75 text-surface tabular-nums pointer-events-none">
                  0:{String(item.duration_sec).padStart(2, '0')}
                </span>
              )}
              {!item.duration_sec && (
                <span className="absolute top-md right-md w-8 h-8 rounded-full bg-on-surface/65 text-surface flex items-center justify-center pointer-events-none">
                  <Play className="w-4 h-4 fill-surface ml-0.5" strokeWidth={1.75} />
                </span>
              )}
            </>
          ) : (
            <img
              src={optimizeCloudinaryUrl(item.url, 800)}
              alt={item.caption || `${title} photo ${idx + 1}`}
              className="w-full h-full object-cover"
            />
          )}

          {item.is_photo_of_the_day && (
            <div className="absolute top-md left-md inline-flex items-center gap-xs px-md py-xs rounded-full bg-on-surface/80 text-surface shadow-sm">
              <Star className="w-3.5 h-3.5 text-terracotta fill-terracotta shrink-0" strokeWidth={1.75} />
              <span className="font-label text-label-sm text-surface whitespace-nowrap">
                Photo of the Day
              </span>
            </div>
          )}
        </figure>
      ))}
    </div>
  )
}

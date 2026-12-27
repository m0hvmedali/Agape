import { Link } from 'react-router'
import type { DayWithMedia } from '@/features/days/useDays'
import { optimizeCloudinaryUrl } from '@/lib/cloudinary'
import type { Profile } from '@/types/database'

interface SharedMemoryBubbleProps {
  day: DayWithMedia
  author?: Profile
}

export function SharedMemoryBubble({ day, author }: SharedMemoryBubbleProps) {
  const cover = day.media.find((m) => m.is_photo_of_the_day) ?? day.media[0]
  const coverUrl = cover?.thumbnail_url || cover?.url

  return (
    <Link
      to={`/days/${day.id}`}
      className="block bg-surface border border-border rounded-card overflow-hidden hover:bg-surface-subtle/40 transition-colors duration-150"
    >
      <div className="flex items-center gap-sm p-sm border-b border-border">
        <div className="w-6 h-6 rounded-full overflow-hidden bg-surface-subtle shrink-0 flex items-center justify-center">
          {author?.avatar_url ? (
            <img
              src={author.avatar_url}
              alt={author.display_name}
              className="w-full h-full object-cover"
            />
          ) : (
            <span className="font-label text-[10px] text-terracotta-deep">
              {(author?.display_name ?? 'A')[0]}
            </span>
          )}
        </div>
        <span className="font-label text-label-md text-on-surface truncate">
          {day.location_name || day.title}
        </span>
        <span className="ml-auto px-sm py-0.5 rounded-full bg-terracotta-tint text-on-terracotta-tint font-label text-label-sm whitespace-nowrap">
          {day.vibe}
        </span>
      </div>

      {coverUrl && (
        <div className="aspect-[4/3] w-full bg-surface-subtle overflow-hidden">
          <img
            src={optimizeCloudinaryUrl(coverUrl, 600)}
            alt={day.title}
            className="w-full h-full object-cover"
          />
        </div>
      )}

      <div className="p-md flex flex-col gap-xs">
        <p className="font-body text-body-sm text-on-surface text-pretty line-clamp-2">
          {day.caption || day.title}
        </p>
        <span className="font-label text-label-sm text-terracotta-deep">Open memory</span>
      </div>
    </Link>
  )
}

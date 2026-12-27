import { CalendarHeart } from 'lucide-react'
import { Link } from 'react-router'
import { cn } from '@/lib/utils'
import type { Profile, SharedEvent } from '@/types/database'

interface PartnerStatusStripProps {
  profiles: Profile[]
  nextEvent: SharedEvent | null
}

function formatDaysUntil(iso: string): string {
  const diffMs = new Date(iso).getTime() - Date.now()
  const days = Math.max(0, Math.ceil(diffMs / (1000 * 60 * 60 * 24)))
  return days === 0 ? 'today' : `in ${days}d`
}

export function PartnerStatusStrip({ profiles, nextEvent }: PartnerStatusStripProps) {
  const partner1 = profiles[0]
  const partner2 = profiles[1]

  return (
    <section
      aria-label="Partner status and next event"
      className="flex items-center justify-between gap-md"
    >
      <div className="flex items-start gap-md shrink-0">
        {[partner1, partner2].map((p, idx) => (
          <div key={p?.id ?? idx} className="flex flex-col items-center gap-xs">
            <div
              className={cn(
                'w-12 h-12 rounded-full overflow-hidden border-2 border-surface bg-surface-subtle shrink-0 flex items-center justify-center',
                idx === 0 ? 'ring-1 ring-terracotta/40' : 'ring-1 ring-border',
              )}
            >
              {p?.avatar_url ? (
                <img src={p.avatar_url} alt={p.display_name} className="w-full h-full object-cover" />
              ) : (
                <span className="font-headline text-title-sm text-terracotta-deep">
                  {(p?.display_name ?? (idx === 0 ? 'A' : 'B'))[0]}
                </span>
              )}
            </div>
            <span
              role="status"
              className={cn(
                'inline-flex items-center px-sm py-0.5 rounded-full border font-label text-label-sm whitespace-nowrap max-w-[92px] truncate',
                idx === 0
                  ? 'bg-terracotta-tint text-on-terracotta-tint border-terracotta/20'
                  : 'bg-surface text-on-surface-muted border-border',
              )}
            >
              {p?.status_text || 'Thinking of you'}
            </span>
          </div>
        ))}
      </div>

      <Link
        to="/events"
        className="flex-1 min-w-0 bg-surface border border-border rounded-card px-md py-sm flex items-center justify-between gap-sm transition-colors duration-150 hover:bg-terracotta-tint"
      >
        <div className="flex flex-col min-w-0">
          <span className="font-label text-label-sm text-on-surface-muted">Next Event</span>
          <span className="font-body text-body-sm text-on-surface font-medium truncate">
            {nextEvent ? (
              <>
                {nextEvent.title}{' '}
                <span className="text-terracotta-deep tabular-nums">
                  {formatDaysUntil(nextEvent.starts_at)}
                </span>
              </>
            ) : (
              'Plan an outing'
            )}
          </span>
        </div>
        <CalendarHeart className="w-4 h-4 text-terracotta shrink-0" strokeWidth={1.75} />
      </Link>
    </section>
  )
}

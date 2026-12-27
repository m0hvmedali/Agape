import { useMemo, useState } from 'react'
import { ArrowLeft, ArrowRight, BookOpen, ChevronLeft, ChevronRight } from 'lucide-react'
import { Link } from 'react-router'
import { AppShell } from '@/components/layout/AppShell'
import { useDays, type DayWithMedia } from '@/features/days/useDays'
import { useEvents } from '@/features/events/useEvents'
import { optimizeCloudinaryUrl } from '@/lib/cloudinary'
import { cn } from '@/lib/utils'
import type { MoodCategory } from '@/types/database'

type CalendarTab = 'mood' | 'photos' | 'timeline'

const MOOD_STYLES: Record<MoodCategory, { cell: string; label: string }> = {
  romantic: { cell: 'bg-terracotta-tint text-terracotta-deep', label: 'Romantic / Special' },
  calm: { cell: 'bg-mood-sage-tint text-mood-sage', label: 'Calm / Cozy' },
  adventure: { cell: 'bg-mood-ochre-tint text-mood-ochre', label: 'Fun / Adventure' },
  productive: { cell: 'bg-mood-slate-tint text-mood-slate', label: 'Study / Productive' },
}

export function CalendarTimelinePage() {
  const { data: days = [] } = useDays()
  const { data: events = [] } = useEvents()

  const [activeTab, setActiveTab] = useState<CalendarTab>('mood')
  const [monthCursor, setMonthCursor] = useState(() => {
    const now = new Date()
    return new Date(now.getFullYear(), now.getMonth(), 1)
  })
  const [selectedDayId, setSelectedDayId] = useState<string | null>(null)

  const year = monthCursor.getFullYear()
  const month = monthCursor.getMonth()
  const monthLabel = monthCursor.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })
  const firstWeekday = new Date(year, month, 1).getDay()
  const daysInMonth = new Date(year, month + 1, 0).getDate()

  const dayByDateMap = useMemo(() => {
    const map = new Map<string, DayWithMedia>()
    for (const d of days) {
      if (!map.has(d.memory_date)) {
        map.set(d.memory_date, d)
      }
    }
    return map
  }, [days])

  const selectedDay = useMemo(() => {
    if (days.length === 0) return null
    return days.find((d) => d.id === selectedDayId) ?? days[0]
  }, [days, selectedDayId])

  const selectedCover = selectedDay
    ? selectedDay.media.find((m) => m.is_photo_of_the_day) ?? selectedDay.media[0]
    : null

  const timelineItems = useMemo(() => {
    const dayNodes = days.map((d) => ({
      id: `day-${d.id}`,
      date: d.memory_date,
      title: d.title,
      subtitle: d.location_name || d.vibe,
      to: `/days/${d.id}`,
      thumb: (d.media.find((m) => m.is_photo_of_the_day) ?? d.media[0])?.thumbnail_url ?? null,
    }))
    const eventNodes = events.map((e) => ({
      id: `ev-${e.id}`,
      date: e.starts_at.slice(0, 10),
      title: e.title,
      subtitle: e.location_name || e.category,
      to: '/events',
      thumb: null,
    }))
    return [...dayNodes, ...eventNodes].sort((a, b) => b.date.localeCompare(a.date))
  }, [days, events])

  const photoArchive = useMemo(() => {
    return days
      .map((d) => ({
        day: d,
        photo: d.media.find((m) => m.is_photo_of_the_day) ?? d.media[0],
      }))
      .filter((x) => Boolean(x.photo))
  }, [days])

  return (
    <AppShell showBottomNav={false}>
      <header className="sticky top-0 z-30 bg-background/95 border-b border-border px-lg pt-lg pb-md flex flex-col gap-md">
        <div className="flex items-center gap-sm min-w-0">
          <Link
            to="/"
            aria-label="Back to Our Book"
            className="inline-flex items-center justify-center w-9 h-9 rounded-full text-on-surface hover:bg-surface-subtle shrink-0"
          >
            <ArrowLeft className="w-5 h-5" strokeWidth={1.75} />
          </Link>
          <h1 className="font-headline text-headline-md text-on-surface">
            Calendar &amp; Timeline
          </h1>
        </div>

        <div
          role="tablist"
          aria-label="View mode"
          className="grid grid-cols-3 gap-xs p-xs rounded-full bg-surface-subtle border border-border"
        >
          {(
            [
              { key: 'mood', label: 'Mood Calendar' },
              { key: 'photos', label: 'Photo Archive' },
              { key: 'timeline', label: 'Our Timeline' },
            ] as const
          ).map((tab) => {
            const active = activeTab === tab.key
            return (
              <button
                key={tab.key}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setActiveTab(tab.key)}
                className={cn(
                  'px-sm py-xs rounded-full font-label text-label-sm whitespace-nowrap transition-colors duration-150 cursor-pointer',
                  active
                    ? 'bg-surface text-on-surface shadow-sm'
                    : 'text-on-surface-muted hover:text-on-surface',
                )}
              >
                {tab.label}
              </button>
            )
          })}
        </div>
      </header>

      <main className="flex-1 px-lg pt-lg pb-16 flex flex-col gap-xl">
        {/* TAB 1: MOOD CALENDAR */}
        {activeTab === 'mood' && (
          <div className="flex flex-col gap-lg">
            <section className="bg-surface border border-border rounded-card p-lg flex flex-col gap-md">
              <div className="flex items-center justify-between gap-sm">
                <h2 className="font-title text-title-sm text-on-surface">{monthLabel}</h2>
                <div className="flex items-center gap-xs">
                  <button
                    type="button"
                    aria-label="Previous month"
                    onClick={() => setMonthCursor(new Date(year, month - 1, 1))}
                    className="w-8 h-8 rounded-full border border-border flex items-center justify-center text-on-surface-muted hover:bg-surface-subtle cursor-pointer"
                  >
                    <ChevronLeft className="w-4 h-4" strokeWidth={1.75} />
                  </button>
                  <button
                    type="button"
                    aria-label="Next month"
                    onClick={() => setMonthCursor(new Date(year, month + 1, 1))}
                    className="w-8 h-8 rounded-full border border-border flex items-center justify-center text-on-surface-muted hover:bg-surface-subtle cursor-pointer"
                  >
                    <ChevronRight className="w-4 h-4" strokeWidth={1.75} />
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-7 gap-xs text-center">
                {['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((d, i) => (
                  <span key={i} className="font-label text-label-sm text-on-surface-muted">
                    {d}
                  </span>
                ))}
              </div>

              <div className="grid grid-cols-7 gap-y-sm gap-x-xs justify-items-center">
                {Array.from({ length: firstWeekday }).map((_, i) => (
                  <span key={`empty-${i}`} aria-hidden="true" />
                ))}
                {Array.from({ length: daysInMonth }, (_, i) => i + 1).map((dayNum) => {
                  const iso = `${year}-${String(month + 1).padStart(2, '0')}-${String(dayNum).padStart(2, '0')}`
                  const entry = dayByDateMap.get(iso)
                  const isSelected = entry && selectedDay?.id === entry.id
                  const moodClass = entry
                    ? MOOD_STYLES[entry.mood_category]?.cell
                    : 'text-on-surface-muted'

                  return (
                    <button
                      key={iso}
                      type="button"
                      onClick={() => {
                        if (entry) setSelectedDayId(entry.id)
                      }}
                      className={cn(
                        'w-9 h-9 rounded-full flex items-center justify-center font-label text-label-md tabular-nums cursor-pointer',
                        moodClass,
                        isSelected && 'ring-2 ring-terracotta-deep ring-offset-1',
                      )}
                    >
                      {dayNum}
                    </button>
                  )
                })}
              </div>
            </section>

            {/* Legend */}
            <section className="grid grid-cols-2 gap-sm px-xs">
              <div className="flex items-center gap-xs">
                <span className="w-3 h-3 rounded-full bg-terracotta shrink-0" />
                <span className="font-label text-label-sm text-on-surface-muted">
                  Romantic / Special
                </span>
              </div>
              <div className="flex items-center gap-xs">
                <span className="w-3 h-3 rounded-full bg-mood-sage shrink-0" />
                <span className="font-label text-label-sm text-on-surface-muted">Calm / Cozy</span>
              </div>
              <div className="flex items-center gap-xs">
                <span className="w-3 h-3 rounded-full bg-mood-ochre shrink-0" />
                <span className="font-label text-label-sm text-on-surface-muted">
                  Fun / Adventure
                </span>
              </div>
              <div className="flex items-center gap-xs">
                <span className="w-3 h-3 rounded-full bg-mood-slate shrink-0" />
                <span className="font-label text-label-sm text-on-surface-muted">
                  Study / Productive
                </span>
              </div>
            </section>

            {/* Selected Day Quick-Preview Card */}
            {selectedDay && (
              <section className="bg-surface border border-border rounded-card p-md flex items-center gap-md">
                {selectedCover && (
                  <img
                    src={optimizeCloudinaryUrl(selectedCover.thumbnail_url || selectedCover.url, 300)}
                    alt={selectedDay.title}
                    className="w-20 h-24 rounded-md object-cover border border-border shrink-0"
                  />
                )}
                <div className="flex flex-col gap-xs flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-xs">
                    <span className="font-label text-label-sm text-on-surface-muted tabular-nums">
                      {selectedDay.memory_date}
                    </span>
                    <span
                      className={cn(
                        'inline-flex items-center px-sm py-0.5 rounded-full font-label text-label-sm whitespace-nowrap',
                        MOOD_STYLES[selectedDay.mood_category]?.cell,
                      )}
                    >
                      {selectedDay.vibe}
                    </span>
                  </div>
                  <h3 className="font-title text-title-sm text-on-surface truncate">
                    {selectedDay.title}
                  </h3>
                  <div className="pt-xs">
                    <Link
                      to={`/days/${selectedDay.id}`}
                      className="inline-flex items-center gap-xs px-md py-xs rounded-full bg-terracotta-deep text-on-terracotta-deep font-label text-label-sm whitespace-nowrap"
                    >
                      <span>Open in Book</span>
                      <BookOpen className="w-3.5 h-3.5" strokeWidth={1.75} />
                    </Link>
                  </div>
                </div>
              </section>
            )}

            {/* Timeline Preview */}
            {timelineItems.length > 0 && (
              <section className="bg-book-page border border-border rounded-card p-lg flex flex-col gap-md">
                <div className="flex items-center justify-between gap-sm">
                  <span className="font-label text-label-sm text-terracotta-deep uppercase tracking-wider">
                    Our Timeline Preview
                  </span>
                  <button
                    type="button"
                    onClick={() => setActiveTab('timeline')}
                    className="inline-flex items-center gap-xs font-label text-label-sm text-terracotta-deep hover:underline cursor-pointer"
                  >
                    <span>Full Timeline</span>
                    <ArrowRight className="w-3.5 h-3.5" strokeWidth={1.75} />
                  </button>
                </div>

                <div className="relative pl-2xl flex flex-col gap-md">
                  <span
                    aria-hidden="true"
                    className="absolute left-2.5 top-2 bottom-2 w-0.5 bg-terracotta/40"
                  />
                  {timelineItems.slice(0, 2).map((item, idx) => (
                    <div key={item.id} className="relative flex items-center justify-between gap-sm">
                      <span
                        aria-hidden="true"
                        className={cn(
                          'absolute -left-2xl top-1/2 -translate-y-1/2 w-2.5 h-2.5 rounded-full ring-4 ring-book-page ml-1.5',
                          idx === 0 ? 'bg-terracotta-deep' : 'bg-terracotta',
                        )}
                      />
                      <div className="flex flex-col min-w-0">
                        <span className="font-title text-title-sm text-on-surface truncate">
                          {item.title}
                        </span>
                        <span className="font-label text-label-sm text-on-surface-muted tabular-nums">
                          {item.date} · {item.subtitle}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            )}
          </div>
        )}

        {/* TAB 2: PHOTO ARCHIVE */}
        {activeTab === 'photos' && (
          <div className="grid grid-cols-3 gap-xs">
            {photoArchive.length === 0 ? (
              <p className="col-span-3 font-body text-body-sm text-on-surface-muted text-center py-xl">
                No photos archived yet.
              </p>
            ) : (
              photoArchive.map(({ day, photo }) => (
                <Link
                  key={day.id}
                  to={`/days/${day.id}`}
                  className="aspect-square rounded-sm overflow-hidden border border-border bg-surface-subtle"
                >
                  <img
                    src={optimizeCloudinaryUrl(photo!.thumbnail_url || photo!.url, 360)}
                    alt={day.title}
                    className="w-full h-full object-cover"
                  />
                </Link>
              ))
            )}
          </div>
        )}

        {/* TAB 3: OUR TIMELINE */}
        {activeTab === 'timeline' && (
          <div className="relative pl-xl flex flex-col gap-xl">
            <span
              aria-hidden="true"
              className="absolute left-3 top-2 bottom-2 w-0.5 bg-terracotta/40"
            />
            {timelineItems.map((item, idx) => (
              <Link
                key={item.id}
                to={item.to}
                className="relative bg-surface border border-border rounded-card p-md flex items-center justify-between gap-md hover:bg-surface-subtle/40 transition-colors"
              >
                <span
                  aria-hidden="true"
                  className={cn(
                    'absolute -left-xl top-1/2 -translate-y-1/2 w-3 h-3 rounded-full ring-4 ring-background ml-1.5',
                    idx === 0 ? 'bg-terracotta-deep' : 'bg-terracotta',
                  )}
                />
                <div className="flex flex-col gap-xs min-w-0">
                  <span className="font-label text-label-sm text-terracotta-deep tabular-nums">
                    {item.date}
                  </span>
                  <h3 className="font-title text-title-sm text-on-surface truncate">
                    {item.title}
                  </h3>
                  <p className="font-body text-body-sm text-on-surface-muted truncate">
                    {item.subtitle}
                  </p>
                </div>
                {item.thumb && (
                  <img
                    src={optimizeCloudinaryUrl(item.thumb, 200)}
                    alt={item.title}
                    className="w-12 h-12 rounded-full object-cover border border-border shrink-0"
                  />
                )}
              </Link>
            ))}
          </div>
        )}
      </main>
    </AppShell>
  )
}

import { useEffect, useMemo, useState } from 'react'
import {
  ArrowLeft,
  Bell,
  BellRing,
  ChevronLeft,
  ChevronRight,
  MapPin,
  Plus,
  Sparkles,
} from 'lucide-react'
import { Link } from 'react-router'
import { AppShell } from '@/components/layout/AppShell'
import { useEvents, useToggleEventReminder } from '@/features/events/useEvents'
import { cn } from '@/lib/utils'
import { useUiStore } from '@/stores/useUiStore'

function getCountdownParts(targetIso: string, nowMs: number) {
  const diff = Math.max(0, new Date(targetIso).getTime() - nowMs)
  const days = Math.floor(diff / (1000 * 60 * 60 * 24))
  const hours = Math.floor((diff / (1000 * 60 * 60)) % 24)
  const mins = Math.floor((diff / (1000 * 60)) % 60)
  return {
    days: String(days).padStart(2, '0'),
    hours: String(hours).padStart(2, '0'),
    mins: String(mins).padStart(2, '0'),
  }
}

export function EventsPage() {
  const { data: events = [], isLoading } = useEvents()
  const toggleReminder = useToggleEventReminder()
  const openComposer = useUiStore((s) => s.openComposer)

  const [nowMs, setNowMs] = useState(() => Date.now())
  const [weekOffset, setWeekOffset] = useState(0)
  const [selectedDateStr, setSelectedDateStr] = useState(() =>
    new Date().toISOString().slice(0, 10),
  )

  useEffect(() => {
    const timer = setInterval(() => setNowMs(Date.now()), 30_000)
    return () => clearInterval(timer)
  }, [])

  const upcomingEvents = useMemo(
    () => events.filter((e) => new Date(e.starts_at).getTime() >= nowMs - 3600_000),
    [events, nowMs],
  )

  const nextEvent = upcomingEvents[0] ?? null
  const countdown = nextEvent ? getCountdownParts(nextEvent.starts_at, nowMs) : null

  const weekDays = useMemo(() => {
    const base = new Date()
    base.setHours(12, 0, 0, 0)
    base.setDate(base.getDate() + weekOffset * 7 - 1)
    return Array.from({ length: 7 }, (_, i) => {
      const d = new Date(base)
      d.setDate(base.getDate() + i)
      const iso = d.toISOString().slice(0, 10)
      const hasEvent = events.some((e) => e.starts_at.slice(0, 10) === iso)
      return {
        iso,
        weekday: d.toLocaleDateString('en-US', { weekday: 'short' }),
        dayNum: d.getDate(),
        hasEvent,
      }
    })
  }, [weekOffset, events])

  const stripMonthLabel = useMemo(() => {
    const first = weekDays[0]?.iso ?? new Date().toISOString().slice(0, 10)
    return new Date(`${first}T12:00:00`).toLocaleDateString('en-US', {
      month: 'long',
      year: 'numeric',
    })
  }, [weekDays])

  return (
    <AppShell showBottomNav={false}>
      {/* Top Header */}
      <header className="sticky top-0 z-30 bg-background/95 border-b border-border px-lg py-md flex items-center justify-between gap-sm">
        <div className="flex items-center gap-sm min-w-0">
          <Link
            to="/space"
            aria-label="Back to Our Space"
            className="inline-flex items-center justify-center w-9 h-9 rounded-full text-on-surface hover:bg-surface-subtle shrink-0"
          >
            <ArrowLeft className="w-5 h-5" strokeWidth={1.75} />
          </Link>
          <h1 className="font-headline text-headline-md text-on-surface truncate">Our Events</h1>
        </div>

        <button
          type="button"
          onClick={() => openComposer('Event')}
          className="inline-flex items-center gap-xs px-md py-sm rounded-full bg-terracotta-deep text-on-terracotta-deep font-label text-label-md whitespace-nowrap shrink-0 hover:bg-terracotta transition-colors duration-150 cursor-pointer"
        >
          <Plus className="w-4 h-4" strokeWidth={2} />
          <span>Add Event</span>
        </button>
      </header>

      <main className="flex-1 px-lg py-lg pb-16 flex flex-col gap-xl">
        {/* Hero Countdown Card */}
        {nextEvent && countdown ? (
          <section
            aria-label="Next milestone countdown"
            className="bg-surface border border-border rounded-card p-xl flex flex-col gap-lg"
          >
            <div className="flex items-center justify-between gap-sm">
              <span className="inline-flex items-center gap-xs px-md py-xs rounded-full bg-terracotta-tint text-on-terracotta-tint border border-terracotta/20 font-label text-label-sm whitespace-nowrap">
                <Sparkles className="w-3.5 h-3.5 text-terracotta" strokeWidth={1.75} />
                <span>Up Next</span>
              </span>

              <span className="font-label text-label-sm text-on-surface-muted tabular-nums">
                {new Date(nextEvent.starts_at).toLocaleDateString('en-US', {
                  month: 'short',
                  day: 'numeric',
                })}{' '}
                ·{' '}
                {new Date(nextEvent.starts_at).toLocaleTimeString([], {
                  hour: 'numeric',
                  minute: '2-digit',
                })}
              </span>
            </div>

            <div className="flex flex-col gap-xs">
              <h2 className="font-headline text-headline-md text-on-surface text-balance">
                {nextEvent.title}
              </h2>
              {nextEvent.location_name && (
                <div className="flex items-center gap-xs text-on-surface-muted">
                  <MapPin className="w-3.5 h-3.5 text-terracotta shrink-0" strokeWidth={1.75} />
                  <span className="font-body text-body-sm text-on-surface-muted">
                    {nextEvent.location_name}
                  </span>
                </div>
              )}
            </div>

            <div className="bg-background border border-border rounded-md p-md grid grid-cols-3 divide-x divide-border text-center">
              <div className="flex flex-col items-center gap-0.5 px-xs">
                <span className="font-headline text-headline-lg text-terracotta-deep tabular-nums">
                  {countdown.days}
                </span>
                <span className="font-label text-label-sm text-on-surface-muted">Days</span>
              </div>
              <div className="flex flex-col items-center gap-0.5 px-xs">
                <span className="font-headline text-headline-lg text-on-surface tabular-nums">
                  {countdown.hours}
                </span>
                <span className="font-label text-label-sm text-on-surface-muted">Hours</span>
              </div>
              <div className="flex flex-col items-center gap-0.5 px-xs">
                <span className="font-headline text-headline-lg text-on-surface tabular-nums">
                  {countdown.mins}
                </span>
                <span className="font-label text-label-sm text-on-surface-muted">Mins</span>
              </div>
            </div>
          </section>
        ) : (
          <section className="book-paper bg-book-page border border-border rounded-card p-xl text-center flex flex-col items-center gap-sm">
            <Sparkles className="w-5 h-5 text-terracotta" strokeWidth={1.75} />
            <h2 className="font-headline text-headline-md text-on-surface">No upcoming countdowns</h2>
            <p className="font-body text-body-sm text-on-surface-muted">
              Add a date night, anniversary, or exam milestone to start counting down together.
            </p>
          </section>
        )}

        {/* Compact Interactive 7-Day Calendar Strip */}
        <section
          aria-label="Weekly calendar strip"
          className="bg-surface border border-border rounded-card p-lg flex flex-col gap-md"
        >
          <div className="flex items-center justify-between">
            <span className="font-title text-title-sm text-on-surface">{stripMonthLabel}</span>
            <div className="flex items-center gap-xs">
              <button
                type="button"
                onClick={() => setWeekOffset((w) => w - 1)}
                aria-label="Previous week"
                className="w-7 h-7 rounded-full border border-border flex items-center justify-center text-on-surface-muted hover:text-on-surface cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" strokeWidth={1.75} />
              </button>
              <button
                type="button"
                onClick={() => setWeekOffset((w) => w + 1)}
                aria-label="Next week"
                className="w-7 h-7 rounded-full border border-border flex items-center justify-center text-on-surface-muted hover:text-on-surface cursor-pointer"
              >
                <ChevronRight className="w-4 h-4" strokeWidth={1.75} />
              </button>
            </div>
          </div>

          <div className="grid grid-cols-7 gap-xs text-center" role="listbox" aria-label="Select date">
            {weekDays.map((d) => {
              const selected = d.iso === selectedDateStr
              return (
                <button
                  key={d.iso}
                  type="button"
                  aria-selected={selected}
                  onClick={() => setSelectedDateStr(d.iso)}
                  className={cn(
                    'flex flex-col items-center gap-1 py-sm rounded-md transition-colors duration-150 cursor-pointer',
                    selected
                      ? 'bg-terracotta-tint border border-terracotta/25'
                      : 'hover:bg-surface-subtle',
                  )}
                >
                  <span
                    className={cn(
                      'font-label text-label-sm',
                      selected ? 'text-terracotta-deep' : 'text-on-surface-muted',
                    )}
                  >
                    {d.weekday}
                  </span>
                  <span
                    className={cn(
                      'font-label text-label-md tabular-nums',
                      selected ? 'text-terracotta-deep' : 'text-on-surface',
                    )}
                  >
                    {d.dayNum}
                  </span>
                  <span
                    className={cn(
                      'w-1.5 h-1.5 rounded-full',
                      d.hasEvent ? 'bg-terracotta' : 'bg-transparent',
                    )}
                    aria-hidden="true"
                  />
                </button>
              )
            })}
          </div>
        </section>

        {/* Upcoming Events List */}
        <section aria-label="Upcoming events" className="flex flex-col gap-md">
          <div className="flex items-center justify-between">
            <h2 className="font-title text-title-sm text-on-surface">Upcoming Events</h2>
            <span className="font-label text-label-sm text-on-surface-muted tabular-nums">
              {upcomingEvents.length} scheduled
            </span>
          </div>

          {isLoading ? (
            <p className="font-body text-body-sm text-on-surface-muted">Loading events…</p>
          ) : (
            <div className="flex flex-col gap-sm">
              {upcomingEvents.map((ev) => (
                <article
                  key={ev.id}
                  className="bg-surface border border-border rounded-card p-lg flex items-center justify-between gap-md"
                >
                  <div className="flex flex-col gap-xs min-w-0">
                    <div className="flex items-center gap-sm">
                      <span
                        className={cn(
                          'px-sm py-0.5 rounded-full border font-label text-label-sm capitalize whitespace-nowrap',
                          ev.category === 'university'
                            ? 'bg-surface-subtle text-on-surface-muted border-border'
                            : 'bg-terracotta-tint text-on-terracotta-tint border-terracotta/20',
                        )}
                      >
                        {ev.category}
                      </span>
                      <span className="font-label text-label-sm text-on-surface-muted tabular-nums">
                        {new Date(ev.starts_at).toLocaleDateString('en-US', {
                          month: 'short',
                          day: 'numeric',
                        })}{' '}
                        ·{' '}
                        {new Date(ev.starts_at).toLocaleTimeString([], {
                          hour: 'numeric',
                          minute: '2-digit',
                        })}
                      </span>
                    </div>
                    <h3 className="font-title text-title-sm text-on-surface truncate">
                      {ev.title}
                    </h3>
                  </div>

                  <button
                    type="button"
                    onClick={() =>
                      toggleReminder.mutate({
                        eventId: ev.id,
                        enabled: ev.reminder_enabled,
                      })
                    }
                    aria-pressed={ev.reminder_enabled}
                    aria-label={`Toggle reminder for ${ev.title}`}
                    className={cn(
                      'w-9 h-9 rounded-full border flex items-center justify-center shrink-0 transition-colors duration-150 cursor-pointer',
                      ev.reminder_enabled
                        ? 'bg-terracotta-tint text-terracotta-deep border-terracotta/25'
                        : 'bg-background text-on-surface-muted border-border hover:text-on-surface',
                    )}
                  >
                    {ev.reminder_enabled ? (
                      <BellRing className="w-4 h-4" strokeWidth={1.75} />
                    ) : (
                      <Bell className="w-4 h-4" strokeWidth={1.75} />
                    )}
                  </button>
                </article>
              ))}
            </div>
          )}
        </section>
      </main>
    </AppShell>
  )
}

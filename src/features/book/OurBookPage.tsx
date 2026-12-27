import { useMemo, useState } from 'react'
import {
  ChevronLeft,
  ChevronRight,
  HeartPulse,
  LayoutGrid,
  MessageCircle,
  Plus,
  Sparkles,
} from 'lucide-react'
import { Link } from 'react-router'
import { AppShell } from '@/components/layout/AppShell'
import { Button } from '@/components/ui/button'
import { BookSpreadCard } from '@/features/book/components/BookSpreadCard'
import { useDays, useProfiles } from '@/features/days/useDays'
import { useSendLovePing } from '@/features/love-ping/useLovePing'
import { useUiStore } from '@/stores/useUiStore'

function computeDaysTogether(startDateStr?: string): number {
  if (!startDateStr) return 1
  const start = new Date(`${startDateStr}T00:00:00`)
  const now = new Date()
  const diff = Math.floor((now.getTime() - start.getTime()) / (1000 * 60 * 60 * 24))
  return Math.max(1, diff + 1)
}

export function OurBookPage() {
  const { data: days = [], isLoading } = useDays()
  const { data: profiles = [] } = useProfiles()
  const openComposer = useUiStore((s) => s.openComposer)
  const sendLovePing = useSendLovePing()
  const [pageIndex, setPageIndex] = useState(0)
  const [pingNotice, setPingNotice] = useState<string | null>(null)

  const safeIndex = days.length > 0 ? Math.min(pageIndex, days.length - 1) : 0
  const currentDay = days[safeIndex]

  const daysTogether = useMemo(() => {
    return computeDaysTogether(profiles[0]?.relationship_start_date)
  }, [profiles])

  const handleRandomMemory = () => {
    if (days.length <= 1) return
    let next = Math.floor(Math.random() * days.length)
    if (next === safeIndex) {
      next = (safeIndex + 1) % days.length
    }
    setPageIndex(next)
  }

  const handleLovePing = async () => {
    try {
      const res = await sendLovePing.mutateAsync(undefined)
      setPingNotice(res?.messageText || 'Love Ping sent!')
    } catch {
      setPingNotice('Could not send Love Ping — check Edge Function setup.')
    }
    setTimeout(() => setPingNotice(null), 2500)
  }

  return (
    <AppShell>
      {/* Top Minimal Bar (Above Book Page) */}
      <header className="sticky top-0 z-30 bg-background/95 px-lg py-md flex items-center justify-between gap-sm">
        <div className="inline-flex items-center gap-xs px-md py-xs rounded-full bg-surface border border-border">
          <span className="w-1.5 h-1.5 rounded-full bg-terracotta shrink-0" aria-hidden="true" />
          <span className="font-label text-label-md text-on-surface tabular-nums whitespace-nowrap">
            Day {daysTogether} Together
          </span>
        </div>

        <div className="flex items-center gap-xs shrink-0">
          <button
            type="button"
            onClick={handleRandomMemory}
            aria-label="Jump to random memory"
            className="inline-flex items-center justify-center w-9 h-9 rounded-full text-on-surface hover:bg-surface-subtle transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-terracotta cursor-pointer"
          >
            <Sparkles className="w-4 h-4" strokeWidth={1.75} />
          </button>

          <button
            type="button"
            onClick={handleLovePing}
            disabled={sendLovePing.isPending}
            aria-label="Send Love Ping"
            className="love-ping-glow inline-flex items-center justify-center w-9 h-9 rounded-full bg-terracotta-tint text-terracotta-deep border border-terracotta/30 transition-transform duration-150 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-terracotta cursor-pointer"
          >
            <HeartPulse className="w-4 h-4 text-terracotta" strokeWidth={2} />
          </button>

          <Link
            to="/chat"
            aria-label="Open direct chat"
            className="relative inline-flex items-center justify-center w-9 h-9 rounded-full text-on-surface hover:bg-surface-subtle transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-terracotta"
          >
            <MessageCircle className="w-4 h-4" strokeWidth={1.75} />
            <span
              aria-hidden="true"
              className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-terracotta ring-2 ring-background"
            />
          </Link>
        </div>
      </header>

      {pingNotice && (
        <div className="mx-lg mb-xs px-md py-xs rounded-full bg-terracotta-tint border border-terracotta/30 text-center">
          <span className="font-label text-label-sm text-terracotta-deep">{pingNotice}</span>
        </div>
      )}

      {/* Main Scrapbook Area */}
      <main className="flex-1 px-md pb-36 flex flex-col gap-md">
        {isLoading ? (
          <div className="book-paper bg-book-page border border-border rounded-r-card rounded-l-sm p-2xl flex flex-col items-center justify-center gap-md min-h-[420px]">
            <span className="font-script text-script-md text-on-surface-muted">
              Turning the pages…
            </span>
          </div>
        ) : currentDay ? (
          <BookSpreadCard
            day={currentDay}
            hasNextPage={safeIndex < days.length - 1}
            onNextPage={() => setPageIndex((i) => Math.min(days.length - 1, i + 1))}
          />
        ) : (
          <article className="book-paper relative bg-book-page border border-border rounded-r-card rounded-l-sm px-xl py-3xl flex flex-col items-center text-center gap-lg min-h-[440px] justify-center">
            <span className="font-label text-label-sm text-terracotta-deep uppercase tracking-wider">
              Chapter One
            </span>
            <h1 className="font-editorial text-editorial-lg text-on-surface">
              Our Book Begins Here
            </h1>
            <p className="font-body text-body-md text-on-surface-muted max-w-[260px]">
              Save your first photo, quiet coffee morning, or late-night walk to start filling these pages.
            </p>
            <Button onClick={() => openComposer('Post')}>
              <Plus className="w-4 h-4" strokeWidth={2} />
              <span>Write Our First Page</span>
            </Button>
          </article>
        )}
      </main>

      {/* Floating Book Page Navigator (Above BottomNav) */}
      <div className="fixed bottom-[72px] inset-x-0 z-30 max-w-[390px] mx-auto px-lg pb-sm flex items-center justify-between gap-sm pointer-events-none">
        <div className="flex-1 bg-surface/95 border border-border rounded-full px-md py-xs shadow-sm flex items-center justify-between gap-sm pointer-events-auto">
          <button
            type="button"
            disabled={safeIndex <= 0 || days.length === 0}
            onClick={() => setPageIndex((i) => Math.max(0, i - 1))}
            className="inline-flex items-center gap-0.5 font-label text-label-sm text-on-surface-muted hover:text-on-surface disabled:opacity-40 transition-colors duration-150 cursor-pointer"
          >
            <ChevronLeft className="w-3.5 h-3.5" strokeWidth={1.75} />
            <span>Prev Day</span>
          </button>

          <span className="font-label text-label-sm text-on-surface tabular-nums">
            {days.length > 0 ? `Page ${safeIndex + 1} / ${days.length}` : 'Page 0 / 0'}
          </span>

          <button
            type="button"
            disabled={safeIndex >= days.length - 1 || days.length === 0}
            onClick={() => setPageIndex((i) => Math.min(days.length - 1, i + 1))}
            className="inline-flex items-center gap-0.5 font-label text-label-sm text-on-surface-muted hover:text-on-surface disabled:opacity-40 transition-colors duration-150 cursor-pointer"
          >
            <span>Next Day</span>
            <ChevronRight className="w-3.5 h-3.5" strokeWidth={1.75} />
          </button>
        </div>

        <Link
          to="/space"
          aria-label="Switch to grid archive"
          className="w-9 h-9 rounded-full bg-surface/95 border border-border shadow-sm flex items-center justify-center text-on-surface hover:bg-surface-subtle transition-colors duration-150 shrink-0 pointer-events-auto focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-terracotta"
        >
          <LayoutGrid className="w-4 h-4" strokeWidth={1.75} />
        </Link>
      </div>
    </AppShell>
  )
}

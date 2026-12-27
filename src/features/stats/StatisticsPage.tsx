import { useMemo, useState, type FormEvent } from 'react'
import { useQuery } from '@tanstack/react-query'
import {
  ArrowLeft,
  Coffee,
  Compass,
  Dices,
  Heart,
  Image as ImageIcon,
  Lock,
  MapPin,
  Music,
  Sparkles,
  Sun,
  X,
} from 'lucide-react'
import { Link, useNavigate } from 'react-router'
import { AppShell } from '@/components/layout/AppShell'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { useAuth } from '@/features/auth/useAuth'
import { useDays, useProfiles } from '@/features/days/useDays'
import {
  useCreateHiddenSurprise,
  useHiddenSurprises,
  useUnlockHiddenSurprise,
} from '@/features/stats/useSurprises'
import { supabase } from '@/lib/supabase'
import type { HiddenSurprise, SoundtrackSong } from '@/types/database'

function computeDaysTogether(startDateStr?: string): number {
  if (!startDateStr) return 1
  const start = new Date(`${startDateStr}T00:00:00`)
  const diff = Math.floor((Date.now() - start.getTime()) / (1000 * 60 * 60 * 24))
  return Math.max(1, diff + 1)
}

export function StatisticsPage() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const { data: days = [] } = useDays()
  const { data: profiles = [] } = useProfiles()
  const { data: surprises = [] } = useHiddenSurprises()
  const unlockSurprise = useUnlockHiddenSurprise()
  const createSurprise = useCreateHiddenSurprise()

  const { data: songs = [] } = useQuery({
    queryKey: ['soundtrack-songs'],
    queryFn: async () => {
      const { data } = await supabase.from('soundtrack_songs').select('*')
      return (data ?? []) as SoundtrackSong[]
    },
  })

  const [activeSurprise, setActiveSurprise] = useState<HiddenSurprise | null>(null)
  const [plantSlot, setPlantSlot] = useState<number | null>(null)
  const [triggerLoc, setTriggerLoc] = useState('Our Book Wax Seal')
  const [secretMsg, setSecretMsg] = useState('')
  const [dayId, setDayId] = useState('')

  const daysTogether = computeDaysTogether(profiles[0]?.relationship_start_date)
  const nextMilestone = Math.ceil((daysTogether + 1) / 100) * 100
  const milestonePct = Math.min(100, Math.round((daysTogether / nextMilestone) * 100))

  const coupleNames =
    profiles.length >= 2
      ? `${profiles[0].display_name} & ${profiles[1].display_name}`
      : profiles[0]?.display_name ?? 'Agape'

  const stats = useMemo(() => {
    const uniquePlaces = new Set(days.map((d) => d.location_name).filter(Boolean)).size
    const totalMedia = days.reduce((acc, d) => acc + d.media.length, 0)

    const moodCounts = { calm: 0, romantic: 0, adventure: 0, productive: 0 }
    const spotCounts = new Map<string, number>()

    for (const d of days) {
      moodCounts[d.mood_category] = (moodCounts[d.mood_category] ?? 0) + 1
      if (d.location_name) {
        spotCounts.set(d.location_name, (spotCounts.get(d.location_name) ?? 0) + 1)
      }
    }

    const totalDays = Math.max(1, days.length)
    const calmPct = Math.round((moodCounts.calm / totalDays) * 100)
    const romanticPct = Math.round((moodCounts.romantic / totalDays) * 100)
    const adventurePct = Math.round((moodCounts.adventure / totalDays) * 100)
    const productivePct = Math.max(0, 100 - calmPct - romanticPct - adventurePct)

    let topSpot = 'Not yet'
    let topSpotCount = 0
    for (const [spot, count] of spotCounts.entries()) {
      if (count > topSpotCount) {
        topSpot = spot
        topSpotCount = count
      }
    }

    return {
      uniquePlaces,
      totalMedia,
      calmPct,
      romanticPct,
      adventurePct,
      productivePct,
      topSpot,
      topSpotCount,
    }
  }, [days])

  const unlockedCount = surprises.filter((s) => s.is_unlocked).length

  const handleRandomMemory = () => {
    if (days.length === 0) return
    const pick = days[Math.floor(Math.random() * days.length)]
    navigate(`/days/${pick.id}`)
  }

  const handleSlotClick = (slotNum: number) => {
    const existing = surprises.find((s) => s.slot_number === slotNum)
    if (!existing) {
      setPlantSlot(slotNum)
      return
    }
    if (!existing.is_unlocked) {
      unlockSurprise.mutate(existing.id)
    }
    setActiveSurprise(existing)
  }

  const handlePlantSurprise = async (e: FormEvent) => {
    e.preventDefault()
    if (!user || plantSlot === null || !secretMsg.trim()) return
    await createSurprise.mutateAsync({
      slotNumber: plantSlot,
      authorId: user.id,
      dayId: dayId || null,
      triggerLocation: triggerLoc,
      secretMessage: secretMsg,
    })
    setSecretMsg('')
    setDayId('')
    setPlantSlot(null)
  }

  return (
    <AppShell showBottomNav={false}>
      <header className="sticky top-0 z-30 bg-background/95 border-b border-border px-lg py-md flex items-center justify-between gap-sm">
        <div className="flex items-center gap-sm min-w-0">
          <Link
            to="/space"
            aria-label="Back to Our Space"
            className="inline-flex items-center justify-center w-9 h-9 rounded-full text-on-surface hover:bg-surface-subtle shrink-0"
          >
            <ArrowLeft className="w-5 h-5" strokeWidth={1.75} />
          </Link>
          <h1 className="font-headline text-headline-md text-on-surface truncate">
            Our Story in Numbers
          </h1>
        </div>

        <button
          type="button"
          onClick={handleRandomMemory}
          disabled={days.length === 0}
          className="inline-flex items-center gap-xs px-md py-xs rounded-full bg-surface border border-border text-on-surface hover:bg-surface-subtle disabled:opacity-50 shrink-0 cursor-pointer"
        >
          <Dices className="w-3.5 h-3.5 text-terracotta-deep shrink-0" strokeWidth={1.75} />
          <span className="font-label text-label-sm whitespace-nowrap">Random Memory</span>
        </button>
      </header>

      <main className="flex-1 px-lg pt-lg pb-16 flex flex-col gap-lg">
        {/* Hero Banner Card */}
        <section
          aria-label="Days Together Milestone"
          className="bg-book-page border border-border rounded-card p-xl flex flex-col gap-md"
        >
          <div className="flex items-center justify-between gap-sm">
            <span className="font-label text-label-sm text-terracotta-deep uppercase tracking-wider">
              Chapter One
            </span>
            <span className="inline-flex items-center gap-xs px-sm py-0.5 rounded-full bg-terracotta-tint text-terracotta-deep border border-terracotta/25">
              <Heart className="w-3 h-3 fill-terracotta text-terracotta shrink-0" strokeWidth={1.75} />
              <span className="font-label text-label-sm whitespace-nowrap">Together</span>
            </span>
          </div>

          <div className="flex flex-col gap-xs">
            <h2 className="font-editorial text-editorial-lg text-on-surface tabular-nums">
              {daysTogether} Days Together
            </h2>
            <p className="font-body text-body-sm text-on-surface-muted tabular-nums">
              Started {profiles[0]?.relationship_start_date ?? '2026-12-12'} · {coupleNames}
            </p>
          </div>

          <div className="flex flex-col gap-xs pt-xs">
            <div className="flex items-center justify-between gap-sm">
              <span className="font-label text-label-sm text-on-surface-muted">
                Next: {nextMilestone}-Day Milestone
              </span>
              <span className="font-label text-label-sm text-terracotta-deep tabular-nums">
                {daysTogether} / {nextMilestone} days
              </span>
            </div>
            <div className="w-full h-2 rounded-full bg-surface-subtle overflow-hidden">
              <div
                className="h-full rounded-full bg-terracotta-deep transition-all duration-300"
                style={{ width: `${milestonePct}%` }}
              />
            </div>
          </div>
        </section>

        {/* 2-Column Bento Analytics Grid */}
        <section aria-label="Story Analytics" className="grid grid-cols-2 gap-md items-stretch">
          <article className="bg-surface border border-border rounded-card p-md flex flex-col justify-between gap-md h-full">
            <div className="w-8 h-8 rounded-full bg-terracotta-tint text-terracotta-deep flex items-center justify-center border border-terracotta/20">
              <Compass className="w-4 h-4" strokeWidth={1.75} />
            </div>
            <div className="flex flex-col gap-xs">
              <span className="font-headline text-headline-lg text-on-surface tabular-nums">
                {days.length}
              </span>
              <span className="font-label text-label-md text-on-surface-muted">Outings Logged</span>
            </div>
          </article>

          <article className="bg-surface border border-border rounded-card p-md flex flex-col justify-between gap-md h-full">
            <div className="w-8 h-8 rounded-full bg-mood-sage-tint text-mood-sage flex items-center justify-center border border-border">
              <MapPin className="w-4 h-4" strokeWidth={1.75} />
            </div>
            <div className="flex flex-col gap-xs">
              <span className="font-headline text-headline-lg text-on-surface tabular-nums">
                {stats.uniquePlaces}
              </span>
              <span className="font-label text-label-md text-on-surface-muted">Places Visited</span>
            </div>
          </article>

          <article className="bg-surface border border-border rounded-card p-md flex flex-col justify-between gap-md h-full">
            <div className="w-8 h-8 rounded-full bg-mood-ochre-tint text-mood-ochre flex items-center justify-center border border-border">
              <ImageIcon className="w-4 h-4" strokeWidth={1.75} />
            </div>
            <div className="flex flex-col gap-xs">
              <span className="font-headline text-headline-lg text-on-surface tabular-nums">
                {stats.totalMedia}
              </span>
              <span className="font-label text-label-md text-on-surface-muted">
                Photos &amp; Videos
              </span>
            </div>
          </article>

          <article className="bg-surface border border-border rounded-card p-md flex flex-col justify-between gap-md h-full">
            <div className="w-8 h-8 rounded-full bg-mood-slate-tint text-mood-slate flex items-center justify-center border border-border">
              <Music className="w-4 h-4" strokeWidth={1.75} />
            </div>
            <div className="flex flex-col gap-xs">
              <span className="font-headline text-headline-lg text-on-surface tabular-nums">
                {songs.length}
              </span>
              <span className="font-label text-label-md text-on-surface-muted">
                Songs in Soundtrack
              </span>
            </div>
          </article>

          <article className="bg-surface border border-border rounded-card p-md flex flex-col justify-between gap-md h-full">
            <div className="flex items-center justify-between gap-xs">
              <span className="font-label text-label-sm text-on-surface-muted uppercase tracking-wider">
                Top Vibe
              </span>
              <Sun className="w-4 h-4 text-mood-sage shrink-0" strokeWidth={1.75} />
            </div>
            <div className="flex flex-col gap-sm">
              <div className="flex items-baseline justify-between gap-xs">
                <span className="font-title text-title-sm text-on-surface">Calm / Cozy</span>
                <span className="font-label text-label-md text-mood-sage tabular-nums">
                  {stats.calmPct}%
                </span>
              </div>
              <div className="w-full h-2 rounded-full overflow-hidden flex gap-0.5 bg-surface-subtle">
                <span className="h-full bg-mood-sage" style={{ width: `${stats.calmPct}%` }} />
                <span className="h-full bg-terracotta" style={{ width: `${stats.romanticPct}%` }} />
                <span className="h-full bg-mood-ochre" style={{ width: `${stats.adventurePct}%` }} />
                <span className="h-full bg-mood-slate" style={{ width: `${stats.productivePct}%` }} />
              </div>
            </div>
          </article>

          <article className="bg-surface border border-border rounded-card p-md flex flex-col justify-between gap-md h-full">
            <div className="flex items-center justify-between gap-xs">
              <span className="font-label text-label-sm text-on-surface-muted uppercase tracking-wider">
                Most Visited
              </span>
              <Coffee className="w-4 h-4 text-terracotta-deep shrink-0" strokeWidth={1.75} />
            </div>
            <div className="flex flex-col gap-xs">
              <span className="font-title text-title-sm text-on-surface truncate">
                {stats.topSpot}
              </span>
              <span className="font-label text-label-sm text-terracotta-deep tabular-nums">
                {stats.topSpotCount} {stats.topSpotCount === 1 ? 'time' : 'times'}
              </span>
            </div>
          </article>
        </section>

        {/* Bottom Card: Hidden Surprises Unlocked */}
        <section
          aria-label="Hidden Surprises Unlocked"
          className="bg-book-page border border-border rounded-card p-lg flex flex-col gap-md"
        >
          <div className="flex items-center gap-sm min-w-0">
            <div className="w-9 h-9 rounded-full bg-terracotta-tint text-terracotta-deep border border-terracotta/25 flex items-center justify-center shrink-0">
              <Sparkles className="w-4 h-4" strokeWidth={1.75} />
            </div>
            <div className="flex flex-col min-w-0">
              <h2 className="font-title text-title-sm text-on-surface">
                Hidden Surprises Unlocked
              </h2>
              <span className="font-label text-label-sm text-terracotta-deep tabular-nums">
                {unlockedCount} / 10 Hidden Easter Eggs Found
              </span>
            </div>
          </div>

          <div className="grid grid-cols-5 gap-sm">
            {Array.from({ length: 10 }, (_, idx) => idx + 1).map((slotNum) => {
              const item = surprises.find((s) => s.slot_number === slotNum)
              const unlocked = Boolean(item?.is_unlocked)
              return (
                <button
                  key={slotNum}
                  type="button"
                  onClick={() => handleSlotClick(slotNum)}
                  aria-label={
                    unlocked
                      ? `View unlocked surprise ${slotNum}`
                      : item
                        ? `Reveal surprise ${slotNum}`
                        : `Plant surprise in slot ${slotNum}`
                  }
                  className={
                    unlocked
                      ? 'h-9 rounded-md bg-terracotta-tint border border-terracotta/30 text-terracotta-deep flex items-center justify-center cursor-pointer'
                      : 'h-9 rounded-md bg-surface border border-border text-on-surface-muted hover:border-terracotta/40 flex items-center justify-center cursor-pointer'
                  }
                >
                  {unlocked ? (
                    <Sparkles className="w-4 h-4" strokeWidth={1.75} />
                  ) : (
                    <Lock className="w-3.5 h-3.5" strokeWidth={1.75} />
                  )}
                </button>
              )
            })}
          </div>

          <p className="font-body text-body-sm text-on-surface-muted text-pretty">
            Secret notes are tucked inside your book pages, wax seals, and quiet corners of the menu.
          </p>
        </section>
      </main>

      {/* Reveal Surprise Modal */}
      {activeSurprise && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-on-surface/40 flex items-center justify-center px-lg"
        >
          <div className="w-full max-w-[340px] book-paper bg-book-page border border-border rounded-card p-xl flex flex-col gap-md">
            <div className="flex items-center justify-between">
              <span className="font-label text-label-sm text-terracotta-deep uppercase tracking-wider">
                Easter Egg #{activeSurprise.slot_number}
              </span>
              <button
                type="button"
                onClick={() => setActiveSurprise(null)}
                className="w-8 h-8 rounded-full bg-surface border border-border flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" strokeWidth={1.75} />
              </button>
            </div>
            <p className="font-script text-script-md text-on-surface">
              “{activeSurprise.secret_message}”
            </p>
            <span className="font-label text-label-sm text-on-surface-muted">
              Found at: {activeSurprise.trigger_location}
            </span>
          </div>
        </div>
      )}

      {/* Plant Surprise Modal */}
      {plantSlot !== null && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-on-surface/40 flex items-center justify-center px-lg"
        >
          <form
            onSubmit={handlePlantSurprise}
            className="w-full max-w-[340px] bg-background border border-border rounded-card p-xl flex flex-col gap-md"
          >
            <div className="flex items-center justify-between">
              <h2 className="font-headline text-headline-md text-on-surface">
                Hide Surprise #{plantSlot}
              </h2>
              <button
                type="button"
                onClick={() => setPlantSlot(null)}
                className="w-8 h-8 rounded-full bg-surface border border-border flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" strokeWidth={1.75} />
              </button>
            </div>
            <Input
              placeholder="Trigger location (e.g. Our Book Wax Seal)"
              value={triggerLoc}
              onChange={(e) => setTriggerLoc(e.target.value)}
            />
            <select
              value={dayId}
              onChange={(e) => setDayId(e.target.value)}
              className="w-full rounded-card bg-surface border border-border px-md py-sm font-body text-body-sm text-on-surface"
            >
              <option value="">Link to a specific Book page (optional)</option>
              {days.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.memory_date} · {d.title}
                </option>
              ))}
            </select>
            <textarea
              rows={3}
              required
              value={secretMsg}
              onChange={(e) => setSecretMsg(e.target.value)}
              placeholder="Write the secret note…"
              className="w-full rounded-card bg-book-page border border-border px-lg py-md font-body text-body-md text-on-surface resize-none"
            />
            <Button type="submit" disabled={createSurprise.isPending} className="w-full">
              {createSurprise.isPending ? 'Hiding…' : 'Hide Easter Egg'}
            </Button>
          </form>
        </div>
      )}
    </AppShell>
  )
}

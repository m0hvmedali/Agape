import { useMemo, useState, type FormEvent } from 'react'
import { ArrowLeft, CalendarCheck, Heart, Plus, Sparkles, X } from 'lucide-react'
import { Link } from 'react-router'
import { AppShell } from '@/components/layout/AppShell'
import { Button } from '@/components/ui/button'
import { useAuth } from '@/features/auth/useAuth'
import { useCheckIns, useCreateCheckIn } from '@/features/checkins/useCheckIns'
import { useProfiles } from '@/features/days/useDays'
import { cn } from '@/lib/utils'

export function CheckInsPage() {
  const { user } = useAuth()
  const { data: profiles = [] } = useProfiles()
  const { data: checkins = [], isLoading } = useCheckIns()
  const createCheckIn = useCreateCheckIn()

  const [composerOpen, setComposerOpen] = useState(false)
  const [strengths, setStrengths] = useState('')
  const [weaknesses, setWeaknesses] = useState('')
  const [selfCritique, setSelfCritique] = useState('')
  const [nextMonthPlan, setNextMonthPlan] = useState('')
  const [rating, setRating] = useState(5)

  const cycleStats = useMemo(() => {
    const startStr = profiles[0]?.relationship_start_date || '2026-12-12'
    const startMs = new Date(`${startStr}T00:00:00`).getTime()
    const totalDays = Math.max(1, Math.floor((Date.now() - startMs) / (1000 * 60 * 60 * 24)) + 1)

    const latest = checkins[0]
    const anchorStr = latest?.checkin_date || startStr
    const anchorMs = new Date(`${anchorStr}T00:00:00`).getTime()
    const daysSinceLast = Math.max(0, Math.floor((Date.now() - anchorMs) / (1000 * 60 * 60 * 24)))
    const daysRemaining = Math.max(0, 30 - daysSinceLast)
    const progressPct = Math.min(100, Math.round((daysSinceLast / 30) * 100))

    const nextDueDate = new Date(anchorMs + 30 * 24 * 60 * 60 * 1000)
      .toISOString()
      .slice(0, 10)

    const nextCycleNumber = Math.max(1, Math.floor(totalDays / 30) || 1)
    const isDue = daysSinceLast >= 30

    return {
      daysSinceLast,
      daysRemaining,
      progressPct,
      nextDueDate,
      nextCycleNumber,
      isDue,
    }
  }, [profiles, checkins])

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    if (!user || !strengths.trim() || !weaknesses.trim() || !selfCritique.trim() || !nextMonthPlan.trim()) {
      return
    }
    await createCheckIn.mutateAsync({
      authorId: user.id,
      cycleNumber: cycleStats.nextCycleNumber,
      strengths,
      weaknesses,
      selfCritique,
      nextMonthPlan,
      rating,
    })
    setStrengths('')
    setWeaknesses('')
    setSelfCritique('')
    setNextMonthPlan('')
    setRating(5)
    setComposerOpen(false)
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
            30-Day Check-ins
          </h1>
        </div>

        <button
          type="button"
          onClick={() => setComposerOpen(true)}
          className="inline-flex items-center gap-xs px-md py-sm rounded-full bg-terracotta-deep text-on-terracotta-deep font-label text-label-md whitespace-nowrap shrink-0 hover:bg-terracotta cursor-pointer"
        >
          <Plus className="w-4 h-4" strokeWidth={2} />
          <span>Write Check-in</span>
        </button>
      </header>

      <main className="flex-1 px-lg py-lg pb-16 flex flex-col gap-lg">
        {/* 30-Day Countdown Hero */}
        <section className="book-paper bg-book-page border border-border rounded-card p-xl flex flex-col gap-md">
          <div className="flex items-center justify-between gap-sm">
            <span className="inline-flex items-center gap-xs font-label text-label-sm text-terracotta-deep uppercase tracking-wider">
              <CalendarCheck className="w-4 h-4" strokeWidth={1.85} />
              <span>Month {cycleStats.nextCycleNumber} Review</span>
            </span>
            <span className="font-label text-label-sm text-on-surface-muted tabular-nums">
              Next: {cycleStats.nextDueDate}
            </span>
          </div>

          <div className="flex flex-col gap-xs">
            <h2 className="font-editorial text-editorial-lg text-on-surface">
              {cycleStats.isDue
                ? 'Time for Our 30-Day Check-in ✨'
                : `${cycleStats.daysRemaining} Days Until Next Check-in`}
            </h2>
            <p dir="rtl" className="font-body text-body-sm text-on-surface-muted leading-relaxed">
              كل 30 يوم بنراجع نفسنا وعلاقتنا — المميزات، العيوب، النقد الذاتي، وإزاي نكون أحسن الشهر اللي بعده. بيوصلنا إشعار تلقائي كل 30 يوم.
            </p>
          </div>

          <div className="flex flex-col gap-xs">
            <div className="flex items-center justify-between font-label text-label-sm text-on-surface-muted tabular-nums">
              <span>Cycle Progress</span>
              <span>{Math.min(30, cycleStats.daysSinceLast)} / 30 days</span>
            </div>
            <div className="h-2.5 w-full rounded-full bg-surface-subtle overflow-hidden border border-border">
              <div
                className="h-full rounded-full bg-terracotta transition-all duration-300"
                style={{ width: `${cycleStats.progressPct}%` }}
              />
            </div>
          </div>

          <Button onClick={() => setComposerOpen(true)} className="w-full">
            <Sparkles className="w-4 h-4" strokeWidth={1.75} />
            <span>Write Month {cycleStats.nextCycleNumber} Check-in</span>
          </Button>
        </section>

        {/* Past Check-ins */}
        {isLoading ? (
          <p className="font-body text-body-sm text-on-surface-muted text-center py-2xl">
            Loading check-ins…
          </p>
        ) : checkins.length === 0 ? (
          <div className="bg-surface border border-border rounded-card p-2xl text-center flex flex-col items-center gap-sm">
            <CalendarCheck className="w-6 h-6 text-terracotta-deep" strokeWidth={1.75} />
            <p className="font-title text-title-sm text-on-surface">First 30-Day Review Ahead</p>
            <p dir="rtl" className="font-body text-body-sm text-on-surface-muted">
              لما نتم 30 يوم هيوصلكم إشعار على التليجرام والتطبيق عشان نكتب مراجعتنا سوا.
            </p>
          </div>
        ) : (
          checkins.map((entry) => {
            const author = profiles.find((p) => p.id === entry.author_id)
            return (
              <article
                key={entry.id}
                className="bg-surface border border-border rounded-card p-lg flex flex-col gap-md"
              >
                <div className="flex items-center justify-between gap-sm">
                  <div className="flex items-center gap-xs">
                    <span className="px-sm py-0.5 rounded-full bg-terracotta-tint text-terracotta-deep border border-terracotta/25 font-label text-label-sm tabular-nums">
                      Month {entry.cycle_number}
                    </span>
                    <span className="font-title text-title-sm text-on-surface">
                      {author?.display_name || 'Partner'}
                    </span>
                  </div>
                  <div className="flex items-center gap-xs">
                    {entry.rating && (
                      <span className="inline-flex items-center gap-0.5 font-label text-label-sm text-terracotta-deep tabular-nums">
                        <Heart className="w-3.5 h-3.5 fill-terracotta text-terracotta" />
                        {entry.rating}/5
                      </span>
                    )}
                    <span className="font-label text-label-sm text-on-surface-muted tabular-nums">
                      {entry.checkin_date}
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-sm">
                  <div className="rounded-md bg-mood-sage-tint/70 border border-mood-sage/20 p-md flex flex-col gap-xs">
                    <span className="font-label text-label-sm text-mood-sage">
                      المميزات · What Went Well
                    </span>
                    <p dir="rtl" className="font-body text-body-sm text-on-surface whitespace-pre-line">
                      {entry.strengths}
                    </p>
                  </div>

                  <div className="rounded-md bg-mood-ochre-tint/70 border border-mood-ochre/20 p-md flex flex-col gap-xs">
                    <span className="font-label text-label-sm text-mood-ochre">
                      العيوب · What Needs Care
                    </span>
                    <p dir="rtl" className="font-body text-body-sm text-on-surface whitespace-pre-line">
                      {entry.weaknesses}
                    </p>
                  </div>

                  <div className="rounded-md bg-mood-slate-tint/70 border border-mood-slate/20 p-md flex flex-col gap-xs">
                    <span className="font-label text-label-sm text-mood-slate">
                      نقد ذاتي · How I Can Be Better
                    </span>
                    <p dir="rtl" className="font-body text-body-sm text-on-surface whitespace-pre-line">
                      {entry.self_critique}
                    </p>
                  </div>

                  <div className="rounded-md bg-terracotta-tint/70 border border-terracotta/20 p-md flex flex-col gap-xs">
                    <span className="font-label text-label-sm text-terracotta-deep">
                      خطة الشهر الجاي · Next Month Together
                    </span>
                    <p dir="rtl" className="font-body text-body-sm text-on-surface whitespace-pre-line">
                      {entry.next_month_plan}
                    </p>
                  </div>
                </div>
              </article>
            )
          })
        )}
      </main>

      {composerOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Write 30-Day Check-in"
          className="fixed inset-0 z-50 bg-on-surface/40 flex items-end justify-center"
        >
          <div className="w-full max-w-[448px] max-h-[90dvh] bg-background rounded-t-lg border-t border-x border-border flex flex-col overflow-hidden">
            <header className="px-lg pt-sm pb-md border-b border-border flex items-center justify-between shrink-0">
              <h2 className="font-headline text-headline-md text-on-surface">
                Month {cycleStats.nextCycleNumber} Check-in
              </h2>
              <button
                type="button"
                onClick={() => setComposerOpen(false)}
                className="w-9 h-9 rounded-full bg-surface border border-border flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" strokeWidth={1.75} />
              </button>
            </header>

            <form onSubmit={handleSubmit} className="p-lg flex flex-col gap-md overflow-y-auto">
              <div className="flex flex-col gap-xs">
                <label dir="rtl" className="font-label text-label-md text-mood-sage">
                  1. المميزات والحاجات الحلوة الشهر ده
                </label>
                <textarea
                  rows={2}
                  dir="rtl"
                  value={strengths}
                  onChange={(e) => setStrengths(e.target.value)}
                  placeholder="إيه أكتر حاجات حلوة عملناها سوا الشهر ده؟"
                  required
                  className="w-full rounded-md bg-surface border border-border px-md py-sm font-body text-body-sm resize-none focus:outline-none focus:border-terracotta"
                />
              </div>

              <div className="flex flex-col gap-xs">
                <label dir="rtl" className="font-label text-label-md text-mood-ochre">
                  2. العيوب والحاجات اللي ضايقتنا
                </label>
                <textarea
                  rows={2}
                  dir="rtl"
                  value={weaknesses}
                  onChange={(e) => setWeaknesses(e.target.value)}
                  placeholder="إيه الحاجات اللي محتاجة تتظبط بينا؟"
                  required
                  className="w-full rounded-md bg-surface border border-border px-md py-sm font-body text-body-sm resize-none focus:outline-none focus:border-terracotta"
                />
              </div>

              <div className="flex flex-col gap-xs">
                <label dir="rtl" className="font-label text-label-md text-mood-slate">
                  3. نقد ذاتي (إزاي أكون أحسن)
                </label>
                <textarea
                  rows={2}
                  dir="rtl"
                  value={selfCritique}
                  onChange={(e) => setSelfCritique(e.target.value)}
                  placeholder="أنا محتاج/ة أغيّر إيه في نفسي الشهر الجاي؟"
                  required
                  className="w-full rounded-md bg-surface border border-border px-md py-sm font-body text-body-sm resize-none focus:outline-none focus:border-terracotta"
                />
              </div>

              <div className="flex flex-col gap-xs">
                <label dir="rtl" className="font-label text-label-md text-terracotta-deep">
                  4. خطة الشهر الجاي
                </label>
                <textarea
                  rows={2}
                  dir="rtl"
                  value={nextMonthPlan}
                  onChange={(e) => setNextMonthPlan(e.target.value)}
                  placeholder="نتفق على إيه للشهر الجديد؟"
                  required
                  className="w-full rounded-md bg-surface border border-border px-md py-sm font-body text-body-sm resize-none focus:outline-none focus:border-terracotta"
                />
              </div>

              <div className="flex items-center justify-between bg-surface border border-border rounded-card px-md py-sm">
                <span className="font-label text-label-md text-on-surface">Month Rating</span>
                <div className="flex items-center gap-xs">
                  {[1, 2, 3, 4, 5].map((n) => (
                    <button
                      key={n}
                      type="button"
                      onClick={() => setRating(n)}
                      className="p-0.5 cursor-pointer"
                    >
                      <Heart
                        className={cn(
                          'w-5 h-5',
                          n <= rating ? 'fill-terracotta text-terracotta' : 'text-border',
                        )}
                      />
                    </button>
                  ))}
                </div>
              </div>

              <Button type="submit" disabled={createCheckIn.isPending} className="w-full">
                {createCheckIn.isPending ? 'Saving…' : 'Save Monthly Check-in'}
              </Button>
            </form>
          </div>
        </div>
      )}
    </AppShell>
  )
}

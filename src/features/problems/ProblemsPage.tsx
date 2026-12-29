import { useState, type FormEvent } from 'react'
import { ArrowLeft, CheckCircle2, HeartHandshake, Plus, ShieldCheck, X } from 'lucide-react'
import { Link } from 'react-router'
import { AppShell } from '@/components/layout/AppShell'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { useAuth } from '@/features/auth/useAuth'
import { useProfiles } from '@/features/days/useDays'
import { useCreateProblem, useProblems, useResolveProblem } from '@/features/problems/useProblems'
import { cn } from '@/lib/utils'

const NEED_TAGS = [
  'نتكلم بهدوء · Direct Talk',
  'نهدى شوية · Space',
  'محتاج/ة دعم · Support',
  'حضن وتطمين · Repair',
]

export function ProblemsPage() {
  const { user } = useAuth()
  const { data: profiles = [] } = useProfiles()
  const { data: problems = [], isLoading } = useProblems()
  const createProblem = useCreateProblem()
  const resolveProblem = useResolveProblem()

  const [filter, setFilter] = useState<'open' | 'resolved' | 'all'>('open')
  const [composerOpen, setComposerOpen] = useState(false)
  const [title, setTitle] = useState('')
  const [body, setBody] = useState('')
  const [needTag, setNeedTag] = useState(NEED_TAGS[0])
  const [resolvingId, setResolvingId] = useState<string | null>(null)
  const [resolutionDraft, setResolutionDraft] = useState('')

  const filtered = problems.filter((p) => (filter === 'all' ? true : p.status === filter))
  const openCount = problems.filter((p) => p.status === 'open').length
  const resolvedCount = problems.filter((p) => p.status === 'resolved').length

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    if (!user || !title.trim() || !body.trim()) return
    await createProblem.mutateAsync({
      authorId: user.id,
      title,
      body,
      needTag,
    })
    setTitle('')
    setBody('')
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
          <h1 className="font-headline text-headline-md text-on-surface truncate">Problems</h1>
        </div>

        <button
          type="button"
          onClick={() => setComposerOpen(true)}
          className="inline-flex items-center gap-xs px-md py-sm rounded-full bg-terracotta-deep text-on-terracotta-deep font-label text-label-md whitespace-nowrap shrink-0 hover:bg-terracotta cursor-pointer"
        >
          <Plus className="w-4 h-4" strokeWidth={2} />
          <span>فضفض / اكتب</span>
        </button>
      </header>

      <main className="flex-1 px-lg py-lg pb-16 flex flex-col gap-lg">
        {/* Motto Banner */}
        <section className="book-paper bg-book-page border border-border rounded-card p-lg flex flex-col gap-sm">
          <div className="flex items-center justify-between gap-sm">
            <span className="inline-flex items-center gap-xs font-label text-label-sm text-mood-sage">
              <ShieldCheck className="w-4 h-4" strokeWidth={1.85} />
              <span>Problem, Not Person</span>
            </span>
            <Link
              to="/rules"
              className="font-label text-label-sm text-terracotta-deep hover:underline"
            >
              Our Rules →
            </Link>
          </div>
          <p dir="rtl" className="font-body text-body-md text-on-surface leading-relaxed">
            أنا وانتِ ضد المشكلة — لو حصل أي موقف ضايقك أو ضايقني نكتبه هنا بصراحة ووضوح عشان نفرّغ ونحلّه سوا.
          </p>
          <div className="flex items-center gap-sm pt-xs">
            <span className="px-sm py-0.5 rounded-full bg-terracotta-tint text-terracotta-deep font-label text-label-sm tabular-nums">
              {openCount} Open
            </span>
            <span className="px-sm py-0.5 rounded-full bg-mood-sage-tint text-mood-sage font-label text-label-sm tabular-nums">
              {resolvedCount} Solved Together
            </span>
          </div>
        </section>

        {/* Filter Tabs */}
        <div className="grid grid-cols-3 p-xs rounded-full bg-surface-subtle border border-border">
          {(['open', 'resolved', 'all'] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setFilter(tab)}
              className={cn(
                'py-xs rounded-full font-label text-label-sm capitalize transition-colors cursor-pointer',
                filter === tab
                  ? 'bg-surface text-on-surface shadow-sm'
                  : 'text-on-surface-muted hover:text-on-surface',
              )}
            >
              {tab}
            </button>
          ))}
        </div>

        {/* List */}
        {isLoading ? (
          <p className="font-body text-body-sm text-on-surface-muted text-center py-2xl">
            Loading…
          </p>
        ) : filtered.length === 0 ? (
          <div className="bg-surface border border-border rounded-card p-2xl text-center flex flex-col items-center gap-sm">
            <HeartHandshake className="w-6 h-6 text-mood-sage" strokeWidth={1.75} />
            <p className="font-title text-title-sm text-on-surface">
              {filter === 'open' ? 'No open problems right now 🌿' : 'No entries yet'}
            </p>
            <p dir="rtl" className="font-body text-body-sm text-on-surface-muted">
              أي حاجة تضايقنا نكتبها هنا أول بأول من غير تلميحات.
            </p>
          </div>
        ) : (
          filtered.map((item) => {
            const author = profiles.find((p) => p.id === item.author_id)
            const isResolved = item.status === 'resolved'
            const isExpanding = resolvingId === item.id

            return (
              <article
                key={item.id}
                className="bg-surface border border-border rounded-card p-lg flex flex-col gap-md"
              >
                <div className="flex items-start justify-between gap-sm">
                  <div className="flex flex-col min-w-0">
                    <h2 dir="rtl" className="font-title text-title-sm text-on-surface">
                      {item.title}
                    </h2>
                    <span className="font-label text-label-sm text-on-surface-muted tabular-nums">
                      {author?.display_name || 'Partner'} · {item.created_at.slice(0, 10)}
                    </span>
                  </div>

                  <span
                    className={cn(
                      'px-sm py-0.5 rounded-full border font-label text-label-sm shrink-0',
                      isResolved
                        ? 'bg-mood-sage-tint text-mood-sage border-mood-sage/25'
                        : 'bg-terracotta-tint text-terracotta-deep border-terracotta/25',
                    )}
                  >
                    {isResolved ? 'Solved ✓' : 'Open'}
                  </span>
                </div>

                {item.need_tag && (
                  <span
                    dir="rtl"
                    className="self-start px-sm py-0.5 rounded-full bg-background border border-border font-label text-label-sm text-on-surface-muted"
                  >
                    {item.need_tag}
                  </span>
                )}

                <p
                  dir="rtl"
                  className="font-body text-body-md text-on-surface whitespace-pre-line leading-relaxed"
                >
                  {item.body}
                </p>

                {isResolved && item.resolution_note && (
                  <div className="rounded-md bg-mood-sage-tint/70 border border-mood-sage/20 px-md py-sm flex flex-col gap-xs">
                    <span className="font-label text-label-sm text-mood-sage">
                      Repair &amp; Agreement
                    </span>
                    <p dir="rtl" className="font-body text-body-sm text-on-surface">
                      {item.resolution_note}
                    </p>
                  </div>
                )}

                {!isResolved && (
                  <div className="pt-xs border-t border-border">
                    {isExpanding ? (
                      <div className="flex flex-col gap-sm">
                        <textarea
                          rows={2}
                          dir="rtl"
                          value={resolutionDraft}
                          onChange={(e) => setResolutionDraft(e.target.value)}
                          placeholder="اتفقنا على إيه أو هدينا الموقف إزاي؟"
                          className="w-full rounded-md bg-background border border-border px-md py-sm font-body text-body-sm resize-none focus:outline-none focus:border-terracotta"
                        />
                        <div className="flex items-center gap-xs">
                          <Button
                            size="sm"
                            disabled={resolveProblem.isPending}
                            onClick={async () => {
                              if (!user) return
                              await resolveProblem.mutateAsync({
                                id: item.id,
                                resolvedBy: user.id,
                                resolutionNote: resolutionDraft,
                                title: item.title,
                              })
                              setResolutionDraft('')
                              setResolvingId(null)
                            }}
                          >
                            <CheckCircle2 className="w-4 h-4" strokeWidth={1.75} />
                            <span>Solved Together ✓</span>
                          </Button>
                          <Button
                            size="sm"
                            variant="secondary"
                            onClick={() => {
                              setResolvingId(null)
                              setResolutionDraft('')
                            }}
                          >
                            Cancel
                          </Button>
                        </div>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setResolvingId(item.id)}
                        className="inline-flex items-center gap-xs font-label text-label-sm text-mood-sage hover:underline cursor-pointer"
                      >
                        <CheckCircle2 className="w-4 h-4" strokeWidth={1.75} />
                        <span>Repair &amp; Mark Solved</span>
                      </button>
                    )}
                  </div>
                )}
              </article>
            )
          })
        )}
      </main>

      {composerOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="New Problem Entry"
          className="fixed inset-0 z-50 bg-on-surface/40 flex items-end justify-center"
        >
          <div className="w-full max-w-[448px] bg-background rounded-t-lg border-t border-x border-border flex flex-col overflow-hidden">
            <header className="px-lg pt-sm pb-md border-b border-border flex items-center justify-between">
              <h2 className="font-headline text-headline-md text-on-surface">
                Problem, Not Person
              </h2>
              <button
                type="button"
                onClick={() => setComposerOpen(false)}
                className="w-9 h-9 rounded-full bg-surface border border-border flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" strokeWidth={1.75} />
              </button>
            </header>

            <form onSubmit={handleSubmit} className="p-lg flex flex-col gap-md">
              <div
                dir="rtl"
                className="rounded-md bg-terracotta-tint border border-terracotta/25 px-md py-sm font-body text-body-sm text-terracotta-deep"
              >
                تذكير: اكتب بوضوح ومن غير تلميحات أو CCDS — إحنا الاتنين ضد المشكلة.
              </div>

              <Input
                dir="rtl"
                placeholder="عنوان الموقف أو الموضوع..."
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                required
              />

              <textarea
                rows={4}
                dir="rtl"
                value={body}
                onChange={(e) => setBody(e.target.value)}
                placeholder="حسيت بإيه؟ وإيه اللي ضايقك بالظبط؟ فرّغ كلامك هنا بهدوء..."
                required
                className="w-full rounded-card bg-surface border border-border px-lg py-md font-body text-body-md text-on-surface resize-none focus:outline-none focus:border-terracotta"
              />

              <div className="flex flex-col gap-xs">
                <span className="font-label text-label-sm text-on-surface-muted">
                  What I need right now
                </span>
                <div className="flex flex-wrap gap-xs">
                  {NEED_TAGS.map((tag) => (
                    <button
                      key={tag}
                      type="button"
                      onClick={() => setNeedTag(tag)}
                      className={cn(
                        'px-md py-xs rounded-full border font-label text-label-sm cursor-pointer',
                        needTag === tag
                          ? 'bg-terracotta-tint text-terracotta-deep border-terracotta/30'
                          : 'bg-surface border-border text-on-surface-muted',
                      )}
                    >
                      {tag}
                    </button>
                  ))}
                </div>
              </div>

              <Button type="submit" disabled={createProblem.isPending} className="w-full">
                {createProblem.isPending ? 'Saving…' : 'Share Safely'}
              </Button>
            </form>
          </div>
        </div>
      )}
    </AppShell>
  )
}

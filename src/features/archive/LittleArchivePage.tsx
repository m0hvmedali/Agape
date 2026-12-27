import { useMemo, useState, type FormEvent } from 'react'
import { ArrowLeft, Plus, Ticket, Upload, X } from 'lucide-react'
import { Link } from 'react-router'
import { AppShell } from '@/components/layout/AppShell'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { useArchiveItems, useCreateArchiveItem } from '@/features/archive/useArchive'
import { useAuth } from '@/features/auth/useAuth'
import { optimizeCloudinaryUrl } from '@/lib/cloudinary'
import { cn } from '@/lib/utils'
import type { MediaPlacement } from '@/types/database'

const CATEGORIES: { key: 'all' | MediaPlacement; label: string }[] = [
  { key: 'all', label: 'All' },
  { key: 'archive_ticket', label: 'Tickets' },
  { key: 'archive_receipt', label: 'Receipts' },
  { key: 'archive_screenshot', label: 'Screenshots' },
  { key: 'archive_candid', label: 'Candid' },
]

export function LittleArchivePage() {
  const { user } = useAuth()
  const { data: items = [], isLoading } = useArchiveItems()
  const createItem = useCreateArchiveItem()

  const [filter, setFilter] = useState<'all' | MediaPlacement>('all')
  const [composerOpen, setComposerOpen] = useState(false)
  const [placement, setPlacement] = useState<MediaPlacement>('archive_ticket')
  const [title, setTitle] = useState('')
  const [subtitle, setSubtitle] = useState('')
  const [dateLabel, setDateLabel] = useState('')
  const [amount, setAmount] = useState('')
  const [file, setFile] = useState<File | null>(null)

  const filtered = useMemo(() => {
    if (filter === 'all') return items
    return items.filter((item) => item.placement === filter)
  }, [items, filter])

  const leftCol = filtered.filter((_, idx) => idx % 2 === 0)
  const rightCol = filtered.filter((_, idx) => idx % 2 === 1)

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    if (!user) return
    await createItem.mutateAsync({
      authorId: user.id,
      placement,
      caption: title,
      file,
      metadata: {
        title: title.trim(),
        subtitle: subtitle.trim(),
        dateLabel: dateLabel.trim(),
        amount: amount.trim(),
      },
    })
    setTitle('')
    setSubtitle('')
    setDateLabel('')
    setAmount('')
    setFile(null)
    setComposerOpen(false)
  }

  const renderCard = (item: (typeof items)[number]) => {
    const meta = (item.metadata ?? {}) as Record<string, string>

    if (item.placement === 'archive_ticket') {
      return (
        <article
          key={item.id}
          className="relative bg-book-page border border-border rounded-card keepsake-shadow overflow-hidden flex flex-col"
        >
          <div className="p-md flex flex-col gap-xs">
            <div className="flex items-center justify-between gap-xs">
              <span className="font-label text-label-sm text-terracotta-deep uppercase tracking-wider">
                Ticket Stub
              </span>
              <Ticket className="w-3.5 h-3.5 text-terracotta-deep shrink-0" strokeWidth={1.75} />
            </div>
            <h2 className="font-title text-title-sm text-on-surface text-balance">
              {meta.title || item.caption || 'Saved Ticket'}
            </h2>
            {meta.subtitle && (
              <p className="font-body text-body-sm text-on-surface-muted">{meta.subtitle}</p>
            )}
          </div>
          <div className="relative flex items-center justify-between my-xs">
            <span aria-hidden="true" className="w-3 h-3 -ml-1.5 rounded-full bg-background border border-border shrink-0" />
            <span aria-hidden="true" className="flex-1 border-t border-dashed border-border mx-xs" />
            <span aria-hidden="true" className="w-3 h-3 -mr-1.5 rounded-full bg-background border border-border shrink-0" />
          </div>
          <div className="px-md pb-md pt-xs flex items-center justify-between gap-xs">
            <span className="font-label text-label-sm text-on-surface tabular-nums">
              {meta.amount || 'Admit Two'}
            </span>
            <span className="font-label text-label-sm px-sm py-0.5 rounded-sm border border-terracotta/40 text-terracotta-deep tabular-nums">
              {meta.dateLabel || item.created_at.slice(0, 10)}
            </span>
          </div>
        </article>
      )
    }

    if (item.placement === 'archive_receipt') {
      return (
        <article
          key={item.id}
          className="relative bg-book-page border border-border rounded-md p-md pt-lg mt-xs keepsake-shadow flex flex-col gap-sm"
        >
          <span
            aria-hidden="true"
            className="absolute -top-2 left-1/2 -translate-x-1/2 w-12 h-3.5 bg-surface-subtle/90 border border-border/80 -rotate-2 shadow-sm"
          />
          <div className="flex flex-col items-center text-center border-b border-dashed border-border pb-xs gap-xs">
            <span className="font-label text-label-md text-on-surface uppercase tracking-wider">
              {meta.title || item.caption || 'Saved Receipt'}
            </span>
            <span className="font-label text-label-sm text-on-surface-muted tabular-nums">
              {meta.dateLabel || item.created_at.slice(0, 10)}
            </span>
          </div>
          {meta.subtitle && (
            <p className="font-body text-body-sm text-on-surface border-b border-dashed border-border pb-xs">
              {meta.subtitle}
            </p>
          )}
          {meta.amount && (
            <div className="flex items-center justify-between gap-xs">
              <span className="font-label text-label-md text-on-surface">Total</span>
              <span className="font-label text-label-md text-terracotta-deep tabular-nums">
                {meta.amount}
              </span>
            </div>
          )}
        </article>
      )
    }

    return (
      <article
        key={item.id}
        className="bg-surface border border-border rounded-sm p-sm pb-md keepsake-shadow flex flex-col gap-sm"
      >
        {item.url && (
          <div className="aspect-[3/4] w-full bg-surface-subtle overflow-hidden border border-border/60">
            <img
              src={optimizeCloudinaryUrl(item.url, 500)}
              alt={item.caption || 'Keepsake'}
              className="w-full h-full object-cover"
            />
          </div>
        )}
        <div className="flex flex-col gap-xs px-xs">
          <span className="font-script text-script-md text-on-surface">
            {meta.title || item.caption || 'Kept moment'}
          </span>
          <span className="font-label text-label-sm text-on-surface-muted tabular-nums">
            {meta.dateLabel || item.created_at.slice(0, 10)}
          </span>
        </div>
      </article>
    )
  }

  return (
    <AppShell showBottomNav={false}>
      <header className="sticky top-0 z-30 bg-background/95 border-b border-border px-lg pt-lg pb-md flex flex-col gap-md">
        <div className="flex items-start justify-between gap-sm">
          <div className="flex items-start gap-sm min-w-0">
            <Link
              to="/space"
              aria-label="Back to Our Space"
              className="inline-flex items-center justify-center w-9 h-9 rounded-full text-on-surface hover:bg-surface-subtle shrink-0 mt-0.5"
            >
              <ArrowLeft className="w-5 h-5" strokeWidth={1.75} />
            </Link>
            <div className="flex flex-col gap-xs min-w-0">
              <h1 className="font-headline text-headline-lg text-on-surface">Little Archive</h1>
              <p className="font-body text-body-sm text-on-surface-muted">
                Tickets, receipts, screenshots &amp; candid moments
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setComposerOpen(true)}
            className="inline-flex items-center gap-xs px-md py-sm rounded-full bg-terracotta-deep text-on-terracotta-deep shadow-sm font-label text-label-sm whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" strokeWidth={2} />
            <span>Keep Something</span>
          </button>
        </div>

        <nav aria-label="Archive categories" className="-mx-lg px-lg flex items-center gap-sm overflow-x-auto no-scrollbar">
          {CATEGORIES.map((cat) => {
            const active = filter === cat.key
            return (
              <button
                key={cat.key}
                type="button"
                aria-pressed={active}
                onClick={() => setFilter(cat.key)}
                className={cn(
                  'px-md py-xs rounded-full border font-label text-label-md whitespace-nowrap shrink-0 cursor-pointer',
                  active
                    ? 'bg-terracotta-tint text-terracotta-deep border-terracotta/30'
                    : 'bg-surface text-on-surface-muted border-border hover:bg-surface-subtle',
                )}
              >
                {cat.label}
              </button>
            )
          })}
        </nav>
      </header>

      <main className="flex-1 px-lg pt-lg pb-16">
        {isLoading ? (
          <p className="font-body text-body-sm text-on-surface-muted text-center py-2xl">
            Opening keepsake box…
          </p>
        ) : filtered.length === 0 ? (
          <div className="bg-surface border border-border rounded-card p-2xl text-center">
            <p className="font-body text-body-sm text-on-surface-muted">
              No keepsakes saved here yet. Tap &ldquo;Keep Something&rdquo; to pin a ticket, receipt, or candid photo.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-md items-start">
            <div className="flex flex-col gap-lg">{leftCol.map(renderCard)}</div>
            <div className="flex flex-col gap-lg">{rightCol.map(renderCard)}</div>
          </div>
        )}
      </main>

      {composerOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Keep Something"
          className="fixed inset-0 z-50 bg-on-surface/40 flex justify-center"
        >
          <div className="w-full max-w-[448px] bg-background rounded-t-lg border-t border-x border-border mt-lg flex flex-col overflow-hidden">
            <header className="px-lg pt-sm pb-md border-b border-border flex items-center justify-between">
              <h2 className="font-headline text-headline-md text-on-surface">Keep Something</h2>
              <button
                type="button"
                onClick={() => setComposerOpen(false)}
                className="w-9 h-9 rounded-full bg-surface border border-border flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" strokeWidth={1.75} />
              </button>
            </header>

            <form onSubmit={handleSubmit} className="p-lg flex flex-col gap-md overflow-y-auto">
              <div className="grid grid-cols-2 gap-xs">
                {CATEGORIES.filter((c) => c.key !== 'all').map((cat) => (
                  <button
                    key={cat.key}
                    type="button"
                    onClick={() => setPlacement(cat.key as MediaPlacement)}
                    className={cn(
                      'py-xs rounded-full font-label text-label-sm border cursor-pointer',
                      placement === cat.key
                        ? 'bg-terracotta-deep text-on-terracotta-deep border-terracotta-deep'
                        : 'bg-surface text-on-surface-muted border-border',
                    )}
                  >
                    {cat.label}
                  </button>
                ))}
              </div>

              <Input
                placeholder="Title (e.g. Cinema Stub / Smouha Roastery)"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                required
              />
              <Input
                placeholder="Details (e.g. Hall 2 / 2x Flat White)"
                value={subtitle}
                onChange={(e) => setSubtitle(e.target.value)}
              />
              <div className="grid grid-cols-2 gap-sm">
                <Input
                  placeholder="Date (e.g. DEC 14)"
                  value={dateLabel}
                  onChange={(e) => setDateLabel(e.target.value)}
                />
                <Input
                  placeholder="Seat / Total"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                />
              </div>

              <label className="bg-surface border border-dashed border-terracotta/40 rounded-card p-md flex items-center justify-center gap-xs cursor-pointer">
                <Upload className="w-4 h-4 text-terracotta-deep" strokeWidth={1.75} />
                <span className="font-label text-label-sm text-terracotta-deep">
                  {file ? file.name : 'Attach photo / screenshot (optional)'}
                </span>
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => setFile(e.target.files?.[0] ?? null)}
                />
              </label>

              <Button type="submit" disabled={createItem.isPending} className="w-full">
                {createItem.isPending ? 'Saving…' : 'Pin to Little Archive'}
              </Button>
            </form>
          </div>
        </div>
      )}
    </AppShell>
  )
}

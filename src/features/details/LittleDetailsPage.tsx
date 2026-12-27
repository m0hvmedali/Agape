import { useMemo, useState, type FormEvent } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import {
  ArrowLeft,
  BookOpen,
  Bookmark,
  Flag,
  Gift,
  Heart,
  Plus,
  Quote,
  Search,
  Smile,
  Sparkles,
  Upload,
  X,
} from 'lucide-react'
import { Link } from 'react-router'
import { AppShell } from '@/components/layout/AppShell'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { useAuth } from '@/features/auth/useAuth'
import { useProfiles } from '@/features/days/useDays'
import { useCreateDetail, useLittleDetails, useToggleDetailPin } from '@/features/details/useDetails'
import { supabase } from '@/lib/supabase'
import { cn } from '@/lib/utils'
import type { LittleDetailCategory } from '@/types/database'

const DETAIL_TABS: { key: 'all' | LittleDetailCategory; label: string; icon: typeof Sparkles }[] = [
  { key: 'all', label: 'All', icon: Sparkles },
  { key: 'first_times', label: 'First Times', icon: Flag },
  { key: 'inside_jokes', label: 'Inside Jokes', icon: Smile },
  { key: 'quotes', label: 'Quotes Said', icon: Quote },
  { key: 'small_gifts', label: 'Small Gifts', icon: Gift },
  { key: 'learned', label: 'Learned About You', icon: BookOpen },
]

const CATEGORY_LABELS: Record<LittleDetailCategory, string> = {
  first_times: 'First Time',
  inside_jokes: 'Inside Joke',
  quotes: 'Quote Said',
  small_gifts: 'Small Gift',
  learned: 'Learned About You',
}

export function LittleDetailsPage() {
  const { user } = useAuth()
  const { data: profiles = [] } = useProfiles()
  const { data, isLoading } = useLittleDetails()
  const createDetail = useCreateDetail()
  const togglePin = useToggleDetailPin()
  const queryClient = useQueryClient()

  const [activeTab, setActiveTab] = useState<'all' | LittleDetailCategory>('all')
  const [searchOpen, setSearchOpen] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const [composerOpen, setComposerOpen] = useState(false)
  const [category, setCategory] = useState<LittleDetailCategory>('inside_jokes')
  const [content, setContent] = useState('')
  const [detailDate, setDetailDate] = useState(() => new Date().toISOString().slice(0, 10))
  const [file, setFile] = useState<File | null>(null)

  const details = data?.details ?? []
  const reactions = data?.reactions ?? []

  const filtered = useMemo(() => {
    return details.filter((d) => {
      if (activeTab !== 'all' && d.category !== activeTab) return false
      if (searchQuery.trim()) {
        return d.content.toLowerCase().includes(searchQuery.trim().toLowerCase())
      }
      return true
    })
  }, [details, activeTab, searchQuery])

  const handleToggleLike = async (detailId: string, alreadyLiked: boolean) => {
    if (!user) return
    if (alreadyLiked) {
      await supabase
        .from('reactions')
        .delete()
        .eq('target_type', 'detail')
        .eq('target_id', detailId)
        .eq('user_id', user.id)
    } else {
      await supabase.from('reactions').upsert(
        { target_type: 'detail', target_id: detailId, user_id: user.id, emoji: '❤️' },
        { onConflict: 'target_type,target_id,user_id' },
      )
    }
    queryClient.invalidateQueries({ queryKey: ['little-details'] })
  }

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    if (!user || !content.trim()) return
    await createDetail.mutateAsync({
      authorId: user.id,
      category,
      content,
      detailDate,
      file,
    })
    setContent('')
    setFile(null)
    setComposerOpen(false)
  }

  return (
    <AppShell showBottomNav={false}>
      <header className="sticky top-0 z-30 bg-background/95 border-b border-border px-lg pt-lg pb-md flex flex-col gap-md">
        <div className="flex items-center justify-between gap-sm">
          <div className="flex items-center gap-sm min-w-0">
            <Link
              to="/space"
              aria-label="Back to Our Space"
              className="inline-flex items-center justify-center w-9 h-9 rounded-full text-on-surface hover:bg-surface-subtle shrink-0"
            >
              <ArrowLeft className="w-5 h-5" strokeWidth={1.75} />
            </Link>
            <h1 className="font-headline text-headline-md text-on-surface truncate">
              The Little Details
            </h1>
          </div>

          <div className="flex items-center gap-xs shrink-0">
            <button
              type="button"
              onClick={() => setSearchOpen((p) => !p)}
              aria-label="Search details"
              className="inline-flex items-center justify-center w-9 h-9 rounded-full text-on-surface hover:bg-surface-subtle cursor-pointer"
            >
              <Search className="w-4 h-4" strokeWidth={1.75} />
            </button>
            <button
              type="button"
              onClick={() => setComposerOpen(true)}
              className="inline-flex items-center gap-xs px-md py-sm rounded-full bg-terracotta-deep text-on-terracotta-deep shadow-sm font-label text-label-sm whitespace-nowrap cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" strokeWidth={2} />
              <span>Capture Detail</span>
            </button>
          </div>
        </div>

        {searchOpen && (
          <div className="flex items-center gap-sm bg-surface border border-border rounded-full px-md py-xs">
            <Search className="w-4 h-4 text-on-surface-muted shrink-0" strokeWidth={1.75} />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search quotes, jokes, gifts..."
              className="w-full bg-transparent border-0 p-0 text-body-sm text-on-surface placeholder:text-on-surface-muted focus:outline-none"
            />
          </div>
        )}

        <nav aria-label="Detail categories" className="-mx-lg px-lg flex items-center gap-sm overflow-x-auto no-scrollbar">
          {DETAIL_TABS.map((tab) => {
            const Icon = tab.icon
            const active = activeTab === tab.key
            return (
              <button
                key={tab.key}
                type="button"
                aria-pressed={active}
                onClick={() => setActiveTab(tab.key)}
                className={cn(
                  'inline-flex items-center gap-xs px-md py-xs rounded-full border font-label text-label-md whitespace-nowrap shrink-0 cursor-pointer',
                  active
                    ? 'bg-terracotta-tint text-terracotta-deep border-terracotta/30'
                    : 'bg-surface text-on-surface-muted border-border hover:bg-surface-subtle',
                )}
              >
                <Icon className="w-3.5 h-3.5 shrink-0" strokeWidth={1.75} />
                <span>{tab.label}</span>
              </button>
            )
          })}
        </nav>
      </header>

      <main className="flex-1 px-lg pt-lg pb-16 flex flex-col gap-lg">
        {isLoading ? (
          <p className="font-body text-body-sm text-on-surface-muted text-center py-2xl">
            Loading index cards…
          </p>
        ) : filtered.length === 0 ? (
          <div className="bg-surface border border-border rounded-card p-2xl text-center">
            <p className="font-body text-body-sm text-on-surface-muted">
              No details captured yet. Save inside jokes, quotes, or small gifts here.
            </p>
          </div>
        ) : (
          filtered.map((detail) => {
            const author = profiles.find((p) => p.id === detail.author_id)
            const isLiked = Boolean(
              user && reactions.some((r) => r.target_id === detail.id && r.user_id === user.id),
            )
            return (
              <article
                key={detail.id}
                className="bg-book-page border border-border rounded-card library-card overflow-hidden flex flex-col"
              >
                <div className="px-lg py-sm border-b border-terracotta/25 flex items-center justify-between gap-sm bg-surface/60">
                  <span
                    className={cn(
                      'font-label text-label-sm px-sm py-0.5 rounded-sm uppercase tracking-wider',
                      detail.category === 'first_times'
                        ? 'bg-success/10 text-success'
                        : detail.category === 'quotes' || detail.category === 'learned'
                          ? 'bg-surface-subtle text-on-surface'
                          : 'bg-terracotta-tint text-terracotta-deep',
                    )}
                  >
                    {CATEGORY_LABELS[detail.category]}
                  </span>

                  <div className="flex items-center gap-sm">
                    <span className="font-label text-label-sm text-on-surface-muted tabular-nums">
                      {detail.detail_date}
                    </span>
                    <div className="w-6 h-6 rounded-full overflow-hidden border border-border bg-surface-subtle flex items-center justify-center">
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
                  </div>
                </div>

                <div className="p-lg flex flex-col gap-md">
                  <div className="flex items-start gap-md">
                    {detail.category === 'quotes' ? (
                      <blockquote className="font-editorial italic text-editorial-lg text-on-surface text-pretty flex-1">
                        “{detail.content}”
                      </blockquote>
                    ) : (
                      <p className="font-body text-body-md text-on-surface text-pretty flex-1">
                        {detail.content}
                      </p>
                    )}

                    {detail.thumbnail_url && (
                      <img
                        src={detail.thumbnail_url}
                        alt=""
                        className="w-16 h-16 rounded-md object-cover border border-border shrink-0"
                      />
                    )}
                  </div>

                  <div className="flex items-center justify-end gap-md pt-xs">
                    <button
                      type="button"
                      onClick={() => void handleToggleLike(detail.id, isLiked)}
                      aria-label="Like detail"
                      aria-pressed={isLiked}
                      className="inline-flex items-center gap-xs text-on-surface-muted hover:text-terracotta-deep cursor-pointer"
                    >
                      <Heart
                        className={cn('w-4 h-4', isLiked && 'fill-terracotta text-terracotta')}
                        strokeWidth={1.75}
                      />
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        togglePin.mutate({ id: detail.id, isPinned: detail.is_pinned_to_book })
                      }
                      aria-pressed={detail.is_pinned_to_book}
                      className={cn(
                        'inline-flex items-center gap-xs px-sm py-xs rounded-full border font-label text-label-sm whitespace-nowrap cursor-pointer',
                        detail.is_pinned_to_book
                          ? 'bg-terracotta-tint border-terracotta/30 text-terracotta-deep'
                          : 'bg-surface border-border text-on-surface-muted hover:text-terracotta-deep',
                      )}
                    >
                      <Bookmark
                        className={cn('w-3.5 h-3.5', detail.is_pinned_to_book && 'fill-terracotta-deep')}
                        strokeWidth={1.75}
                      />
                      <span>{detail.is_pinned_to_book ? 'Pinned' : 'Pin to Book'}</span>
                    </button>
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
          aria-label="Capture Detail"
          className="fixed inset-0 z-50 bg-on-surface/40 flex justify-center"
        >
          <div className="w-full max-w-[448px] bg-background rounded-t-lg border-t border-x border-border mt-lg flex flex-col overflow-hidden">
            <header className="px-lg pt-sm pb-md border-b border-border flex items-center justify-between">
              <h2 className="font-headline text-headline-md text-on-surface">Capture Detail</h2>
              <button
                type="button"
                onClick={() => setComposerOpen(false)}
                className="w-9 h-9 rounded-full bg-surface border border-border flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" strokeWidth={1.75} />
              </button>
            </header>

            <form onSubmit={handleSubmit} className="p-lg flex flex-col gap-md overflow-y-auto">
              <div className="flex flex-wrap gap-xs">
                {(Object.keys(CATEGORY_LABELS) as LittleDetailCategory[]).map((key) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setCategory(key)}
                    className={cn(
                      'px-md py-xs rounded-full font-label text-label-sm border cursor-pointer',
                      category === key
                        ? 'bg-terracotta-deep text-on-terracotta-deep border-terracotta-deep'
                        : 'bg-surface text-on-surface-muted border-border',
                    )}
                  >
                    {CATEGORY_LABELS[key]}
                  </button>
                ))}
              </div>

              <textarea
                rows={4}
                required
                value={content}
                onChange={(e) => setContent(e.target.value)}
                placeholder="Write the joke, quote, first time, or small detail…"
                className="w-full rounded-card bg-book-page border border-border px-lg py-md font-body text-body-md text-on-surface resize-none focus:outline-none focus:border-terracotta"
              />

              <Input
                type="date"
                value={detailDate}
                onChange={(e) => setDetailDate(e.target.value)}
              />

              <label className="bg-surface border border-dashed border-terracotta/40 rounded-card p-md flex items-center justify-center gap-xs cursor-pointer">
                <Upload className="w-4 h-4 text-terracotta-deep" strokeWidth={1.75} />
                <span className="font-label text-label-sm text-terracotta-deep">
                  {file ? file.name : 'Optional thumbnail photo'}
                </span>
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => setFile(e.target.files?.[0] ?? null)}
                />
              </label>

              <Button type="submit" disabled={createDetail.isPending} className="w-full">
                {createDetail.isPending ? 'Saving…' : 'Save Detail'}
              </Button>
            </form>
          </div>
        </div>
      )}
    </AppShell>
  )
}

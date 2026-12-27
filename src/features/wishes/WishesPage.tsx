import { useMemo, useState, type FormEvent } from 'react'
import { ArrowLeft, ArrowRight, MapPin, Plus, Sparkles } from 'lucide-react'
import { Link } from 'react-router'
import { AppShell } from '@/components/layout/AppShell'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { useAuth } from '@/features/auth/useAuth'
import { useCreateWish, useToggleWishFulfilled, useWishes } from '@/features/wishes/useWishes'
import { cn } from '@/lib/utils'
import { useUiStore } from '@/stores/useUiStore'

type WishFilter = 'all' | 'todo' | 'fulfilled'

export function WishesPage() {
  const { user } = useAuth()
  const { data: wishes = [], isLoading } = useWishes()
  const createWish = useCreateWish()
  const toggleWish = useToggleWishFulfilled()
  const openComposer = useUiStore((s) => s.openComposer)

  const [filter, setFilter] = useState<WishFilter>('all')
  const [showAdd, setShowAdd] = useState(false)
  const [title, setTitle] = useState('')
  const [locationName, setLocationName] = useState('')

  const filteredWishes = useMemo(() => {
    if (filter === 'todo') return wishes.filter((w) => !w.is_fulfilled)
    if (filter === 'fulfilled') return wishes.filter((w) => w.is_fulfilled)
    return wishes
  }, [wishes, filter])

  const handleAddWish = async (e: FormEvent) => {
    e.preventDefault()
    if (!user || !title.trim()) return
    await createWish.mutateAsync({
      authorId: user.id,
      title,
      locationName,
    })
    setTitle('')
    setLocationName('')
    setShowAdd(false)
  }

  return (
    <AppShell showBottomNav={false}>
      <header className="sticky top-0 z-30 bg-background/95 border-b border-border px-lg pt-lg pb-md flex flex-col gap-md">
        <div className="flex items-center justify-between gap-sm">
          <div className="flex items-center gap-sm min-w-0">
            <Link
              to="/space"
              aria-label="Back to Our Space"
              className="inline-flex items-center justify-center w-9 h-9 rounded-full text-on-surface hover:bg-surface-subtle transition-colors duration-150 shrink-0"
            >
              <ArrowLeft className="w-5 h-5" strokeWidth={1.75} />
            </Link>
            <h1 className="font-headline text-headline-md text-on-surface truncate">Our Wishes</h1>
          </div>

          <button
            type="button"
            onClick={() => setShowAdd((p) => !p)}
            className="inline-flex items-center gap-xs px-md py-sm rounded-full bg-terracotta-deep text-on-terracotta-deep font-label text-label-md whitespace-nowrap shrink-0 hover:bg-terracotta transition-colors duration-150 cursor-pointer"
          >
            <Plus className="w-4 h-4" strokeWidth={2} />
            <span>Add Wish</span>
          </button>
        </div>

        <div className="flex items-center gap-xs" role="tablist" aria-label="Filter wishes">
          {(
            [
              { key: 'all', label: `All (${wishes.length})` },
              { key: 'todo', label: 'To Do' },
              { key: 'fulfilled', label: 'Fulfilled' },
            ] as const
          ).map((pill) => {
            const active = filter === pill.key
            return (
              <button
                key={pill.key}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setFilter(pill.key)}
                className={cn(
                  'px-md py-xs rounded-full font-label text-label-sm whitespace-nowrap transition-colors duration-150 cursor-pointer',
                  active
                    ? 'bg-terracotta-tint text-terracotta-deep border border-terracotta/30'
                    : 'bg-surface border border-border text-on-surface-muted hover:text-on-surface',
                )}
              >
                {pill.label}
              </button>
            )
          })}
        </div>
      </header>

      <main className="flex-1 px-lg py-lg pb-16 flex flex-col gap-md">
        {showAdd && (
          <form
            onSubmit={handleAddWish}
            className="bg-surface border border-border rounded-card p-lg flex flex-col gap-sm"
          >
            <span className="font-title text-title-sm text-on-surface">New Bucket List Wish</span>
            <Input
              placeholder="e.g. Watch sunrise on the Corniche"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              required
            />
            <Input
              placeholder="Optional place (e.g. Stanley Bridge)"
              value={locationName}
              onChange={(e) => setLocationName(e.target.value)}
            />
            <div className="flex justify-end gap-sm pt-xs">
              <Button variant="secondary" size="sm" onClick={() => setShowAdd(false)}>
                Cancel
              </Button>
              <Button type="submit" size="sm" disabled={createWish.isPending}>
                {createWish.isPending ? 'Saving…' : 'Save Wish'}
              </Button>
            </div>
          </form>
        )}

        {isLoading ? (
          <p className="font-body text-body-sm text-on-surface-muted text-center py-2xl">
            Loading wishes…
          </p>
        ) : filteredWishes.length === 0 ? (
          <div className="bg-surface border border-border rounded-card p-2xl text-center flex flex-col items-center gap-sm">
            <Sparkles className="w-6 h-6 text-terracotta-deep" strokeWidth={1.75} />
            <p className="font-title text-title-sm text-on-surface">No wishes here yet</p>
            <p className="font-body text-body-sm text-on-surface-muted">
              Add places to visit, foods to try, or little adventures to check off together.
            </p>
          </div>
        ) : (
          <div className="bg-surface border border-border rounded-card divide-y divide-border overflow-hidden">
            {filteredWishes.map((wish) => (
              <article key={wish.id} className="p-lg flex flex-col gap-sm">
                <div className="flex items-start gap-md">
                  <input
                    type="checkbox"
                    checked={wish.is_fulfilled}
                    onChange={() =>
                      toggleWish.mutate({ wishId: wish.id, isFulfilled: wish.is_fulfilled })
                    }
                    aria-label={`Mark ${wish.title} as fulfilled`}
                    className="mt-0.5 w-4 h-4 rounded-sm border-border text-terracotta focus:ring-terracotta cursor-pointer"
                  />
                  <div className="flex flex-col gap-xs flex-1 min-w-0">
                    <span
                      className={cn(
                        'font-body text-body-md',
                        wish.is_fulfilled
                          ? 'text-on-surface-muted line-through'
                          : 'text-on-surface',
                      )}
                    >
                      {wish.title}
                    </span>
                    {wish.location_name && (
                      <span className="inline-flex items-center gap-xs font-label text-label-sm text-on-surface-muted">
                        <MapPin className="w-3 h-3 text-terracotta shrink-0" strokeWidth={1.75} />
                        {wish.location_name}
                      </span>
                    )}
                  </div>
                </div>

                {wish.is_fulfilled && (
                  <div className="pl-7 flex items-center">
                    {wish.converted_day_id ? (
                      <Link
                        to={`/days/${wish.converted_day_id}`}
                        className="inline-flex items-center gap-xs font-label text-label-sm text-terracotta-deep hover:underline"
                      >
                        <span>View Memory</span>
                        <ArrowRight className="w-3.5 h-3.5" strokeWidth={1.75} />
                      </Link>
                    ) : (
                      <button
                        type="button"
                        onClick={() =>
                          openComposer('Post', {
                            title: wish.title,
                            locationName: wish.location_name ?? undefined,
                            wishId: wish.id,
                          })
                        }
                        className="inline-flex items-center gap-xs px-md py-xs rounded-full bg-terracotta-deep text-on-terracotta-deep font-label text-label-sm hover:bg-terracotta transition-colors duration-150 cursor-pointer"
                      >
                        <Sparkles className="w-3.5 h-3.5" strokeWidth={1.75} />
                        <span>Turn into Memory</span>
                      </button>
                    )}
                  </div>
                )}
              </article>
            ))}
          </div>
        )}
      </main>
    </AppShell>
  )
}

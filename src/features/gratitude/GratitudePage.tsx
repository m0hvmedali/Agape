import { useState, type FormEvent } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { ArrowLeft, Heart, HeartHandshake, Plus } from 'lucide-react'
import { Link } from 'react-router'
import { AppShell } from '@/components/layout/AppShell'
import { Button } from '@/components/ui/button'
import { useAuth } from '@/features/auth/useAuth'
import { useProfiles } from '@/features/days/useDays'
import { notifyPartner } from '@/lib/notifyPartner'
import { supabase } from '@/lib/supabase'
import { cn } from '@/lib/utils'
import type { GratitudeEntry, Reaction } from '@/types/database'

export function GratitudePage() {
  const { user } = useAuth()
  const { data: profiles = [] } = useProfiles()
  const queryClient = useQueryClient()

  const [showAdd, setShowAdd] = useState(false)
  const [body, setBody] = useState('')

  const { data, isLoading } = useQuery({
    queryKey: ['gratitude'],
    queryFn: async () => {
      const [entriesRes, reactRes] = await Promise.all([
        supabase.from('gratitude_entries').select('*').order('entry_date', { ascending: false }),
        supabase.from('reactions').select('*').eq('target_type', 'gratitude'),
      ])
      if (entriesRes.error) throw entriesRes.error
      if (reactRes.error) throw reactRes.error
      return {
        entries: (entriesRes.data ?? []) as GratitudeEntry[],
        reactions: (reactRes.data ?? []) as Reaction[],
      }
    },
  })

  const createEntry = useMutation({
    mutationFn: async (text: string) => {
      if (!user) return
      const { error } = await supabase.from('gratitude_entries').insert({
        author_id: user.id,
        body: text.trim(),
      })
      if (error) throw error
    },
    onSuccess: (_data, text) => {
      queryClient.invalidateQueries({ queryKey: ['gratitude'] })
      notifyPartner({ eventType: 'gratitude', preview: text.trim().slice(0, 80) })
      setBody('')
      setShowAdd(false)
    },
  })

  const handleToggleLike = async (entryId: string, alreadyLiked: boolean) => {
    if (!user) return
    if (alreadyLiked) {
      await supabase
        .from('reactions')
        .delete()
        .eq('target_type', 'gratitude')
        .eq('target_id', entryId)
        .eq('user_id', user.id)
    } else {
      await supabase.from('reactions').upsert(
        { target_type: 'gratitude', target_id: entryId, user_id: user.id, emoji: '❤️' },
        { onConflict: 'target_type,target_id,user_id' },
      )
    }
    queryClient.invalidateQueries({ queryKey: ['gratitude'] })
  }

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault()
    if (!body.trim()) return
    createEntry.mutate(body)
  }

  const entries = data?.entries ?? []
  const reactions = data?.reactions ?? []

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
          <h1 className="font-headline text-headline-md text-on-surface truncate">Gratitude</h1>
        </div>

        <button
          type="button"
          onClick={() => setShowAdd((p) => !p)}
          className="inline-flex items-center gap-xs px-md py-sm rounded-full bg-terracotta-deep text-on-terracotta-deep font-label text-label-md whitespace-nowrap shrink-0 hover:bg-terracotta cursor-pointer"
        >
          <Plus className="w-4 h-4" strokeWidth={2} />
          <span>Add Note</span>
        </button>
      </header>

      <main className="flex-1 px-lg py-lg pb-16 flex flex-col gap-lg">
        {showAdd && (
          <form
            onSubmit={handleSubmit}
            className="bg-surface border border-border rounded-card p-lg flex flex-col gap-sm"
          >
            <span className="font-title text-title-sm text-on-surface">
              Thankful for today…
            </span>
            <textarea
              rows={3}
              required
              value={body}
              onChange={(e) => setBody(e.target.value)}
              placeholder="Write one quiet thing you appreciated today…"
              className="w-full rounded-card bg-book-page border border-border px-lg py-md font-body text-body-md text-on-surface resize-none focus:outline-none focus:border-terracotta"
            />
            <div className="flex justify-end gap-sm">
              <Button variant="secondary" size="sm" onClick={() => setShowAdd(false)}>
                Cancel
              </Button>
              <Button type="submit" size="sm" disabled={createEntry.isPending}>
                {createEntry.isPending ? 'Saving…' : 'Save Note'}
              </Button>
            </div>
          </form>
        )}

        {isLoading ? (
          <p className="font-body text-body-sm text-on-surface-muted text-center py-2xl">
            Loading appreciation notes…
          </p>
        ) : entries.length === 0 ? (
          <div className="bg-surface border border-border rounded-card p-2xl text-center flex flex-col items-center gap-sm">
            <HeartHandshake className="w-6 h-6 text-terracotta-deep" strokeWidth={1.75} />
            <p className="font-title text-title-sm text-on-surface">Daily Appreciation</p>
            <p className="font-body text-body-sm text-on-surface-muted">
              Capture the small thoughtful things your partner did today.
            </p>
          </div>
        ) : (
          entries.map((entry) => {
            const author = profiles.find((p) => p.id === entry.author_id)
            const isLiked = Boolean(
              user && reactions.some((r) => r.target_id === entry.id && r.user_id === user.id),
            )
            return (
              <article
                key={entry.id}
                className="bg-book-page border border-border rounded-card library-card p-lg flex flex-col gap-md"
              >
                <div className="flex items-center justify-between gap-sm">
                  <div className="flex items-center gap-sm">
                    <div className="w-7 h-7 rounded-full overflow-hidden border border-border bg-surface-subtle flex items-center justify-center">
                      {author?.avatar_url ? (
                        <img
                          src={author.avatar_url}
                          alt={author.display_name}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <span className="font-label text-label-sm text-terracotta-deep">
                          {(author?.display_name ?? 'A')[0]}
                        </span>
                      )}
                    </div>
                    <span className="font-title text-title-sm text-on-surface">
                      {author?.display_name ?? 'Partner'}
                    </span>
                  </div>
                  <span className="font-label text-label-sm text-on-surface-muted tabular-nums">
                    {entry.entry_date}
                  </span>
                </div>

                <p className="font-body text-body-md text-on-surface text-pretty">{entry.body}</p>

                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={() => void handleToggleLike(entry.id, isLiked)}
                    aria-label="Heart gratitude note"
                    className="inline-flex items-center gap-xs text-on-surface-muted hover:text-terracotta-deep cursor-pointer"
                  >
                    <Heart
                      className={cn('w-4 h-4', isLiked && 'fill-terracotta text-terracotta')}
                      strokeWidth={1.75}
                    />
                  </button>
                </div>
              </article>
            )
          })
        )}
      </main>
    </AppShell>
  )
}

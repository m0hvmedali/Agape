import { useMemo } from 'react'
import { HeartPulse, MessageCircle, Plus } from 'lucide-react'
import { Link } from 'react-router'
import { AppShell } from '@/components/layout/AppShell'
import { Button } from '@/components/ui/button'
import { useAuth } from '@/features/auth/useAuth'
import { useDays, useProfiles, useToggleBookmark } from '@/features/days/useDays'
import { FeedNoteCard } from '@/features/feed/components/FeedNoteCard'
import { FeedPostCard } from '@/features/feed/components/FeedPostCard'
import { PartnerStatusStrip } from '@/features/feed/components/PartnerStatusStrip'
import { useAddComment, useFeedMetadata, useToggleReaction } from '@/features/feed/useFeed'
import { useNotionWorkspace } from '@/features/notion/useNotion'
import { useUiStore } from '@/stores/useUiStore'

export function HomeFeedPage() {
  const { user } = useAuth()
  const { data: days = [], isLoading } = useDays()
  const { data: notionData, isLoading: notionLoading } = useNotionWorkspace()
  const { data: profiles = [] } = useProfiles()
  const { data: meta } = useFeedMetadata()
  const toggleReaction = useToggleReaction()
  const toggleBookmark = useToggleBookmark()
  const addComment = useAddComment()
  const openComposer = useUiStore((s) => s.openComposer)
  const openLovePing = useUiStore((s) => s.openLovePing)

  const reactions = meta?.reactions ?? []
  const comments = meta?.comments ?? []
  const reflections = meta?.reflections ?? []

  const feedItems = useMemo(() => {
    const dayItems = days.map((day) => ({
      kind: 'day' as const,
      sortTime: new Date(day.created_at).getTime(),
      day,
    }))
    const noteItems = (notionData?.pages ?? []).map((page) => ({
      kind: 'note' as const,
      sortTime: new Date(page.updated_at || page.created_at).getTime(),
      page,
    }))
    return [...dayItems, ...noteItems].sort((a, b) => b.sortTime - a.sortTime)
  }, [days, notionData?.pages])

  return (
    <AppShell>
      {/* Top App Bar */}
      <header className="sticky top-0 z-30 bg-background/95 border-b border-border px-lg py-md flex items-center justify-between gap-sm">
        <Link to="/" className="flex items-baseline gap-0.5 shrink-0">
          <span className="font-headline text-headline-md text-on-surface tracking-tight">
            agape
          </span>
          <span className="w-1.5 h-1.5 rounded-full bg-terracotta inline-block" />
        </Link>

        {/* Centered Segmented Pill Toggle ("Posts" | "Reels") */}
        <div
          role="tablist"
          aria-label="Feed mode"
          className="inline-flex items-center p-xs rounded-full bg-surface-subtle border border-border"
        >
          <Link
            to="/feed"
            role="tab"
            aria-selected="true"
            className="px-md py-xs rounded-full bg-surface text-on-surface shadow-sm"
          >
            <span className="font-label text-label-sm whitespace-nowrap">Posts</span>
          </Link>
          <Link
            to="/reels"
            role="tab"
            aria-selected="false"
            className="px-md py-xs rounded-full text-on-surface-muted hover:text-on-surface transition-colors duration-150"
          >
            <span className="font-label text-label-sm whitespace-nowrap">Reels</span>
          </Link>
        </div>

        <div className="flex items-center gap-xs shrink-0">
          <button
            type="button"
            onClick={openLovePing}
            aria-label="Send Love Ping"
            className="love-ping-glow relative inline-flex items-center justify-center w-9 h-9 rounded-full bg-terracotta-tint text-terracotta-deep border border-terracotta/30 transition-transform duration-150 active:scale-95 cursor-pointer"
          >
            <HeartPulse className="w-4 h-4 text-terracotta" strokeWidth={2} />
          </button>

          <Link
            to="/chat"
            aria-label="Open direct chat"
            className="relative inline-flex items-center justify-center w-9 h-9 rounded-full text-on-surface hover:bg-surface-subtle transition-colors duration-150"
          >
            <MessageCircle className="w-5 h-5" strokeWidth={1.75} />
            <span
              aria-hidden="true"
              className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-terracotta ring-2 ring-background"
            />
          </Link>
        </div>
      </header>

      {/* Main Feed Content */}
      <main className="flex-1 px-lg pt-lg pb-28 flex flex-col gap-xl">
        <PartnerStatusStrip profiles={profiles} nextEvent={meta?.nextEvent ?? null} />

        {isLoading || notionLoading ? (
          <p className="font-body text-body-sm text-on-surface-muted text-center py-2xl">
            Loading moments…
          </p>
        ) : feedItems.length === 0 ? (
          <div className="book-paper bg-book-page border border-border rounded-card p-2xl text-center flex flex-col items-center gap-md">
            <h2 className="font-editorial text-editorial-lg text-on-surface">No posts yet</h2>
            <p className="font-body text-body-sm text-on-surface-muted">
              Share your first photo or quiet memory to start our private feed.
            </p>
            <Button onClick={() => openComposer('Post')}>
              <Plus className="w-4 h-4" strokeWidth={2} />
              <span>Share First Memory</span>
            </Button>
          </div>
        ) : (
          feedItems.map((item) => {
            if (item.kind === 'note') {
              return <FeedNoteCard key={`note-${item.page.id}`} page={item.page} profiles={profiles} />
            }
            const day = item.day
            const isLiked = Boolean(
              user &&
                reactions.some(
                  (r) =>
                    r.target_type === 'day' && r.target_id === day.id && r.user_id === user.id,
                ),
            )
            return (
              <FeedPostCard
                key={day.id}
                day={day}
                currentUserId={user?.id ?? ''}
                profiles={profiles}
                comments={comments.filter((c) => c.day_id === day.id)}
                reflections={reflections.filter((r) => r.day_id === day.id)}
                isLiked={isLiked}
                onToggleLike={() => {
                  if (!user) return
                  toggleReaction.mutate({
                    targetType: 'day',
                    targetId: day.id,
                    userId: user.id,
                    alreadyLiked: isLiked,
                    targetLabel: `بوست "${day.title}"`,
                  })
                }}
                onToggleBookmark={() =>
                  toggleBookmark.mutate({ dayId: day.id, isBookmarked: day.is_bookmarked })
                }
                onAddComment={async (body) => {
                  if (!user) return
                  await addComment.mutateAsync({
                    dayId: day.id,
                    authorId: user.id,
                    body,
                    dayTitle: day.title,
                  })
                }}
              />
            )
          })
        )}
      </main>
    </AppShell>
  )
}

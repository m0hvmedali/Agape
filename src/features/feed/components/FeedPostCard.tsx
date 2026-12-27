import { useState, type FormEvent } from 'react'
import { Bookmark, Feather, Heart, Lock, MapPin, MessageSquare } from 'lucide-react'
import { Link } from 'react-router'
import { extractFirstUrl, WebsiteFrameCard } from '@/components/shared/WebsiteFrameCard'
import type { DayWithMedia } from '@/features/days/useDays'
import { optimizeCloudinaryUrl } from '@/lib/cloudinary'
import { cn } from '@/lib/utils'
import type { Comment, Profile, Reflection } from '@/types/database'

interface FeedPostCardProps {
  day: DayWithMedia
  currentUserId: string
  profiles: Profile[]
  comments: Comment[]
  reflections: Reflection[]
  isLiked: boolean
  onToggleLike: () => void
  onToggleBookmark: () => void
  onAddComment: (body: string) => Promise<void>
}

export function FeedPostCard({
  day,
  currentUserId,
  profiles,
  comments,
  reflections,
  isLiked,
  onToggleLike,
  onToggleBookmark,
  onAddComment,
}: FeedPostCardProps) {
  const [slideIdx, setSlideIdx] = useState(0)
  const [showComments, setShowComments] = useState(false)
  const [commentDraft, setCommentDraft] = useState('')

  const author = profiles.find((p) => p.id === day.author_id)
  const authorName = author?.display_name ?? 'Partner'
  const myReflection = reflections.find((r) => r.author_id === currentUserId)
  const partnerReflection = reflections.find((r) => r.author_id !== currentUserId)

  const slides = day.media.filter((m) => m.media_type === 'photo')
  const currentSlide = slides[slideIdx] ?? slides[0]
  const embedUrl = extractFirstUrl(day.caption)

  const handleCommentSubmit = async (e: FormEvent) => {
    e.preventDefault()
    if (!commentDraft.trim()) return
    await onAddComment(commentDraft)
    setCommentDraft('')
  }

  return (
    <article className="bg-surface border border-border rounded-card overflow-hidden p-lg flex flex-col gap-md">
      {/* Post Header */}
      <header className="flex items-center justify-between gap-sm">
        <div className="flex items-center gap-md min-w-0">
          <div className="w-9 h-9 rounded-full overflow-hidden border border-border bg-surface-subtle shrink-0 flex items-center justify-center">
            {author?.avatar_url ? (
              <img src={author.avatar_url} alt={authorName} className="w-full h-full object-cover" />
            ) : (
              <span className="font-label text-label-sm text-terracotta-deep">{authorName[0]}</span>
            )}
          </div>
          <div className="flex flex-col min-w-0">
            <div className="flex items-center gap-xs">
              <span className="font-title text-title-sm text-on-surface">{authorName}</span>
              <span className="text-on-surface-muted text-label-sm" aria-hidden="true">
                ·
              </span>
              <span className="font-label text-label-sm text-on-surface-muted tabular-nums">
                {day.memory_date}
              </span>
            </div>
            {day.location_name && (
              <div className="flex items-center gap-xs text-on-surface-muted min-w-0">
                <MapPin className="w-3.5 h-3.5 text-terracotta shrink-0" strokeWidth={1.75} />
                <span className="font-label text-label-md text-on-surface-muted truncate">
                  {day.location_name}
                </span>
              </div>
            )}
          </div>
        </div>

        <span className="inline-flex items-center px-md py-xs rounded-full bg-terracotta-tint text-on-terracotta-tint border border-terracotta/20 font-label text-label-sm whitespace-nowrap shrink-0">
          {day.vibe}
        </span>
      </header>

      {/* 4:5 Photo Carousel */}
      {currentSlide && (
        <div className="relative w-full aspect-[4/5] bg-surface-subtle rounded-md overflow-hidden">
          <Link to={`/days/${day.id}`} className="block w-full h-full">
            <img
              src={optimizeCloudinaryUrl(currentSlide.url, 800)}
              alt={currentSlide.caption || day.title}
              className="w-full h-full object-cover"
            />
          </Link>

          {slides.length > 1 && (
            <div className="absolute bottom-md inset-x-0 flex items-center justify-center gap-xs">
              {slides.map((s, idx) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => setSlideIdx(idx)}
                  aria-label={`Photo ${idx + 1} of ${slides.length}`}
                  className={cn(
                    'rounded-full transition-all duration-150 cursor-pointer',
                    idx === slideIdx ? 'w-2 h-2 bg-surface' : 'w-1.5 h-1.5 bg-surface/60',
                  )}
                />
              ))}
            </div>
          )}
        </div>
      )}

      {/* Embedded Website Frame (if caption contains a website link) */}
      {embedUrl && <WebsiteFrameCard url={embedUrl} title={day.title} />}

      {/* Action Bar */}
      <div className="flex items-center justify-between pt-xs">
        <div className="flex items-center gap-lg">
          <button
            type="button"
            onClick={onToggleLike}
            aria-label="Like memory"
            aria-pressed={isLiked}
            className="inline-flex items-center gap-xs text-terracotta-deep transition-transform duration-150 active:scale-90 cursor-pointer"
          >
            <Heart
              className={cn('w-5 h-5', isLiked ? 'fill-terracotta text-terracotta' : 'text-on-surface')}
              strokeWidth={1.75}
            />
          </button>

          <button
            type="button"
            onClick={() => setShowComments((p) => !p)}
            aria-label="Comment on memory"
            className="inline-flex items-center gap-xs text-on-surface hover:text-terracotta-deep transition-colors duration-150 cursor-pointer"
          >
            <MessageSquare className="w-5 h-5" strokeWidth={1.75} />
            {comments.length > 0 && (
              <span className="font-label text-label-sm tabular-nums">{comments.length}</span>
            )}
          </button>

          <button
            type="button"
            onClick={onToggleBookmark}
            aria-label="Bookmark memory"
            aria-pressed={day.is_bookmarked}
            className="inline-flex items-center gap-xs text-on-surface hover:text-terracotta-deep transition-colors duration-150 cursor-pointer"
          >
            <Bookmark
              className={cn(
                'w-5 h-5',
                day.is_bookmarked ? 'fill-terracotta text-terracotta' : 'text-on-surface',
              )}
              strokeWidth={1.75}
            />
          </button>
        </div>

        <Link
          to="/map"
          aria-label="Open on map"
          className="inline-flex items-center gap-xs px-sm py-xs rounded-full bg-background border border-border text-on-surface-muted hover:text-on-surface transition-colors duration-150"
        >
          <MapPin className="w-3.5 h-3.5 text-terracotta" strokeWidth={1.75} />
          <span className="font-label text-label-sm">Pin</span>
        </Link>
      </div>

      {/* Caption */}
      <p className="font-body text-body-md text-on-surface text-pretty">
        <span className="font-semibold">{authorName}</span>{' '}
        {embedUrl && day.caption.trim() === embedUrl ? day.title : day.caption || day.title}
      </p>

      {/* Expandable Comments */}
      {showComments && (
        <div className="bg-background border border-border rounded-md p-md flex flex-col gap-sm">
          {comments.map((c) => {
            const cAuthor = profiles.find((p) => p.id === c.author_id)?.display_name ?? 'Partner'
            return (
              <p key={c.id} className="font-body text-body-sm text-on-surface">
                <span className="font-semibold">{cAuthor}</span> {c.body}
              </p>
            )
          })}
          <form onSubmit={handleCommentSubmit} className="flex items-center gap-xs pt-xs">
            <input
              type="text"
              value={commentDraft}
              onChange={(e) => setCommentDraft(e.target.value)}
              placeholder="Add a comment…"
              className="flex-1 rounded-full bg-surface border border-border px-md py-xs font-body text-body-sm focus:outline-none focus:border-terracotta"
            />
            <button
              type="submit"
              className="px-md py-xs rounded-full bg-terracotta-deep text-on-terracotta-deep font-label text-label-sm cursor-pointer"
            >
              Post
            </button>
          </form>
        </div>
      )}

      {/* Inline Our Reflections Split Card */}
      {day.dual_reflections_enabled && (
        <Link
          to={`/days/${day.id}`}
          aria-label="Our Reflections"
          className="bg-background border border-border rounded-md p-md flex flex-col gap-sm hover:bg-surface-subtle/40 transition-colors duration-150"
        >
          <div className="flex items-center justify-between">
            <span className="font-label text-label-md text-on-surface font-semibold">
              Our Reflections
            </span>
            <span className="font-label text-label-sm text-terracotta-deep">
              {myReflection && partnerReflection ? 'Both shared' : 'Tap to view'}
            </span>
          </div>

          <div className="grid grid-cols-2 gap-sm items-stretch">
            <div className="bg-surface border border-border rounded-sm p-sm flex flex-col gap-xs h-full">
              <div className="flex items-center justify-between gap-xs">
                <span className="font-label text-label-sm text-terracotta-deep font-medium">
                  My View
                </span>
                <Feather className="w-3 h-3 text-terracotta" strokeWidth={1.75} />
              </div>
              <p className="font-body text-body-sm text-on-surface text-pretty line-clamp-2">
                {myReflection?.body || 'Tap to add your view'}
              </p>
            </div>

            <div className="bg-surface-subtle/70 border border-dashed border-border rounded-sm p-sm flex flex-col justify-between gap-xs h-full">
              <div className="flex items-center justify-between gap-xs">
                <span className="font-label text-label-sm text-on-surface-muted font-medium">
                  Your View
                </span>
                <Lock className="w-3 h-3 text-on-surface-muted" strokeWidth={1.75} />
              </div>
              <p className="font-label text-label-sm text-on-surface-muted text-pretty line-clamp-2">
                {myReflection && partnerReflection
                  ? partnerReflection.body
                  : 'Blind-reveal until both write'}
              </p>
            </div>
          </div>
        </Link>
      )}
    </article>
  )
}

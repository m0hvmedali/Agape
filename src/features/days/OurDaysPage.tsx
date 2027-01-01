import { useRef, useState } from 'react'
import { ArrowLeft, Bookmark, ImagePlus, Pencil, Pin, Quote } from 'lucide-react'
import { Link, useParams } from 'react-router'
import { AppShell } from '@/components/layout/AppShell'
import { extractFirstUrl, WebsiteFrameCard } from '@/components/shared/WebsiteFrameCard'
import { useAuth } from '@/features/auth/useAuth'
import { QuickHighlightsBento } from '@/features/days/components/QuickHighlightsBento'
import { SnapMediaCarousel } from '@/features/days/components/SnapMediaCarousel'
import { TwoPerspectivesSplit } from '@/features/days/components/TwoPerspectivesSplit'
import {
  useAddMediaToDay,
  useDayDetail,
  useProfiles,
  useSubmitReflection,
  useToggleBookmark,
  useUpdateDayRating,
} from '@/features/days/useDays'
import { cn } from '@/lib/utils'

function formatHeaderDate(dateStr: string): string {
  const date = new Date(`${dateStr}T12:00:00`)
  return date.toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'short',
    day: 'numeric',
  })
}

export function OurDaysPage() {
  const { id } = useParams<{ id: string }>()
  const { user } = useAuth()
  const { data, isLoading } = useDayDetail(id)
  const { data: profiles = [] } = useProfiles()
  const toggleBookmark = useToggleBookmark()
  const updateRating = useUpdateDayRating()
  const submitReflection = useSubmitReflection()
  const addMediaToDay = useAddMediaToDay()
  const mediaInputRef = useRef<HTMLInputElement | null>(null)
  const [uploadProgress, setUploadProgress] = useState<{ done: number; total: number } | null>(null)
  const [uploadNotice, setUploadNotice] = useState<string | null>(null)

  if (isLoading || !data) {
    return (
      <AppShell showBottomNav={false}>
        <header className="sticky top-0 z-30 bg-background/95 border-b border-border px-lg py-md flex items-center gap-sm">
          <Link
            to="/"
            aria-label="Back to Our Book"
            className="inline-flex items-center justify-center w-9 h-9 rounded-full text-on-surface hover:bg-surface-subtle"
          >
            <ArrowLeft className="w-5 h-5" strokeWidth={1.75} />
          </Link>
          <span className="font-title text-title-sm text-on-surface">Loading memory…</span>
        </header>
      </AppShell>
    )
  }

  const { day, media, reflections, reflectionStatuses } = data

  return (
    <AppShell showBottomNav={false}>
      {/* Top Navigation */}
      <header className="sticky top-0 z-30 bg-background/95 border-b border-border px-lg py-md flex items-center justify-between gap-sm">
        <div className="flex items-center gap-sm min-w-0">
          <Link
            to="/"
            aria-label="Back to Our Book"
            className="inline-flex items-center justify-center w-9 h-9 rounded-full text-on-surface hover:bg-surface-subtle transition-colors duration-150 shrink-0"
          >
            <ArrowLeft className="w-5 h-5" strokeWidth={1.75} />
          </Link>
          <span className="font-title text-title-sm text-on-surface tabular-nums truncate">
            {formatHeaderDate(day.memory_date)}
          </span>
        </div>

        <div className="flex items-center gap-xs shrink-0">
          <button
            type="button"
            aria-label="Edit memory"
            className="inline-flex items-center justify-center w-9 h-9 rounded-full text-on-surface hover:bg-surface-subtle transition-colors duration-150 cursor-pointer"
          >
            <Pencil className="w-4 h-4" strokeWidth={1.75} />
          </button>
          <button
            type="button"
            onClick={() =>
              toggleBookmark.mutate({ dayId: day.id, isBookmarked: day.is_bookmarked })
            }
            aria-label="Bookmark this day"
            aria-pressed={day.is_bookmarked}
            className={cn(
              'inline-flex items-center justify-center w-9 h-9 rounded-full transition-colors duration-150 cursor-pointer',
              day.is_bookmarked
                ? 'bg-terracotta-tint text-terracotta-deep'
                : 'text-on-surface hover:bg-surface-subtle',
            )}
          >
            <Bookmark
              className={cn('w-4 h-4', day.is_bookmarked && 'fill-terracotta-deep')}
              strokeWidth={1.75}
            />
          </button>
        </div>
      </header>

      {/* Main Scrollable Content */}
      <main className="flex-1 px-lg pt-lg pb-3xl flex flex-col gap-2xl">
        {/* Hero Section */}
        <section aria-label="Memory Hero" className="flex flex-col gap-md">
          <div className="flex items-start justify-between gap-sm">
            <h1 className="font-editorial text-editorial-lg text-on-surface text-balance">
              {day.title}
            </h1>
            <span className="inline-flex items-center gap-xs px-md py-xs rounded-full bg-terracotta-tint border border-terracotta/25 shrink-0">
              <span className="w-1.5 h-1.5 rounded-full bg-terracotta" aria-hidden="true" />
              <span className="font-label text-label-sm text-terracotta-deep whitespace-nowrap">
                {day.vibe}
              </span>
            </span>
          </div>

          {media.length > 0 && <SnapMediaCarousel media={media} title={day.title} />}
          {extractFirstUrl(day.caption) && (
            <WebsiteFrameCard url={extractFirstUrl(day.caption)!} title={day.title} />
          )}

          {user && (
            <div className="flex flex-col gap-xs">
              <input
                ref={mediaInputRef}
                type="file"
                accept="image/*,video/*"
                multiple
                className="hidden"
                onChange={async (e) => {
                  const picked = e.target.files ? Array.from(e.target.files) : []
                  if (picked.length === 0 || !user || !id) return
                  setUploadNotice(null)
                  setUploadProgress({ done: 0, total: picked.length })
                  try {
                    const res = await addMediaToDay.mutateAsync({
                      dayId: id,
                      authorId: user.id,
                      files: picked,
                      existingCount: media.length,
                      onProgress: (done, total) => setUploadProgress({ done, total }),
                    })
                    setUploadNotice(
                      res.failedCount > 0
                        ? `تم رفع ${res.uploadedCount} ملفات (${res.failedCount} فشلوا)`
                        : `تم رفع ${res.uploadedCount} صور/فيديوهات بنجاح ❤️`,
                    )
                  } catch (err) {
                    setUploadNotice(err instanceof Error ? err.message : 'فشل رفع الملفات')
                  } finally {
                    setUploadProgress(null)
                    if (mediaInputRef.current) mediaInputRef.current.value = ''
                  }
                }}
              />

              <button
                type="button"
                disabled={addMediaToDay.isPending}
                onClick={() => mediaInputRef.current?.click()}
                className="w-full rounded-card border border-dashed border-terracotta/45 bg-terracotta-tint/45 hover:bg-terracotta-tint px-lg py-md flex items-center justify-center gap-sm text-terracotta-deep font-label text-label-md transition-colors cursor-pointer disabled:opacity-60"
              >
                <ImagePlus className="w-4 h-4" strokeWidth={1.85} />
                <span>
                  {addMediaToDay.isPending && uploadProgress
                    ? `جاري الرفع ${uploadProgress.done} / ${uploadProgress.total}…`
                    : 'إضافة صور / فيديوهات للبوست ده'}
                </span>
              </button>

              {uploadNotice && (
                <p className="font-label text-label-sm text-terracotta-deep text-center">
                  {uploadNotice}
                </p>
              )}
            </div>
          )}
        </section>

        {/* Quick Highlights 2x2 Bento */}
        <QuickHighlightsBento
          day={day}
          onRateMyDay={(value) =>
            updateRating.mutate({ dayId: day.id, field: 'rating_partner_1', value })
          }
        />

        {/* Two Perspectives (Blind-Reveal) */}
        {day.dual_reflections_enabled && user && (
          <TwoPerspectivesSplit
            currentUserId={user.id}
            profiles={profiles}
            reflections={reflections}
            reflectionStatuses={reflectionStatuses}
            isSubmitting={submitReflection.isPending}
            onSubmitMyView={async (body) => {
              await submitReflection.mutateAsync({
                dayId: day.id,
                authorId: user.id,
                body,
              })
            }}
          />
        )}

        {/* Bottom Editorial Cards */}
        <section aria-label="Editorial Notes" className="flex flex-col gap-md">
          {day.quote_text && (
            <blockquote className="bg-surface border border-border rounded-card p-xl flex flex-col gap-sm">
              <div className="flex items-center justify-between gap-sm">
                <span className="font-label text-label-sm text-terracotta-deep uppercase tracking-wider">
                  Quote of the Day
                </span>
                <Quote className="w-4 h-4 text-terracotta shrink-0" strokeWidth={1.75} />
              </div>
              <p className="font-editorial italic text-editorial-lg text-on-surface text-pretty">
                “{day.quote_text}”
              </p>
              {day.quote_author && (
                <footer className="font-body text-body-sm text-on-surface-muted">
                  — {day.quote_author}
                </footer>
              )}
            </blockquote>
          )}

          {day.funny_moment && (
            <article className="relative bg-book-page border border-border rounded-card p-xl pt-2xl index-card-paper flex flex-col gap-sm">
              <span
                aria-hidden="true"
                className="absolute -top-2 left-1/2 -translate-x-1/2 w-14 h-4 bg-terracotta-tint border border-terracotta/30 rounded-sm shadow-sm"
              />
              <div className="flex items-center justify-between gap-sm">
                <span className="font-script text-script-md text-terracotta-deep">
                  Unforgettable / Funny Moment
                </span>
                <Pin className="w-4 h-4 text-terracotta-deep shrink-0" strokeWidth={1.75} />
              </div>
              <p className="font-body text-body-md text-on-surface text-pretty">
                {day.funny_moment}
              </p>
            </article>
          )}
        </section>
      </main>
    </AppShell>
  )
}

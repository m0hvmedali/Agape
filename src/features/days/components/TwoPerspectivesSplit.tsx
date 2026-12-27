import { useState } from 'react'
import { Lock } from 'lucide-react'
import type { ReflectionStatusRow } from '@/features/days/useDays'
import type { Profile, Reflection } from '@/types/database'

interface TwoPerspectivesSplitProps {
  currentUserId: string
  profiles: Profile[]
  reflections: Reflection[]
  reflectionStatuses: ReflectionStatusRow[]
  onSubmitMyView: (body: string) => Promise<void>
  isSubmitting: boolean
}

export function TwoPerspectivesSplit({
  currentUserId,
  profiles,
  reflections,
  reflectionStatuses,
  onSubmitMyView,
  isSubmitting,
}: TwoPerspectivesSplitProps) {
  const [draft, setDraft] = useState('')
  const [nudged, setNudged] = useState(false)

  const myProfile = profiles.find((p) => p.id === currentUserId)
  const partnerProfile = profiles.find((p) => p.id !== currentUserId)
  const partnerName = partnerProfile?.display_name ?? 'Partner'

  const myReflection = reflections.find((r) => r.author_id === currentUserId)
  const partnerReflection = reflections.find((r) => r.author_id !== currentUserId)
  const partnerHasWritten = reflectionStatuses.some((s) => s.author_id !== currentUserId)

  const writtenCount = (myReflection ? 1 : 0) + (partnerHasWritten ? 1 : 0)

  const handleSave = async () => {
    if (!draft.trim()) return
    await onSubmitMyView(draft)
    setDraft('')
  }

  return (
    <section aria-label="Two Perspectives" className="flex flex-col gap-md">
      <div className="flex items-center justify-between gap-sm">
        <h2 className="font-headline text-headline-md text-on-surface">Two Perspectives</h2>
        <span className="font-label text-label-sm text-on-surface-muted tabular-nums">
          {writtenCount} of 2 added
        </span>
      </div>

      <div className="grid grid-cols-2 gap-md items-stretch">
        {/* Left Card: My View */}
        <article className="bg-surface border border-border rounded-card p-md flex flex-col gap-sm h-full">
          <div className="flex items-center gap-sm">
            <div className="w-7 h-7 rounded-full overflow-hidden border border-border bg-surface-subtle shrink-0 flex items-center justify-center">
              {myProfile?.avatar_url ? (
                <img
                  src={myProfile.avatar_url}
                  alt={myProfile.display_name}
                  className="w-full h-full object-cover"
                />
              ) : (
                <span className="font-label text-label-sm text-terracotta-deep">
                  {(myProfile?.display_name ?? 'M')[0]}
                </span>
              )}
            </div>
            <span className="font-label text-label-md text-on-surface">My View</span>
          </div>

          {myReflection ? (
            <p className="font-body text-body-sm text-on-surface-muted text-pretty">
              {myReflection.body}
            </p>
          ) : (
            <div className="flex flex-col gap-sm flex-1 justify-between">
              <textarea
                rows={3}
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                placeholder="Write how today felt to you…"
                className="w-full rounded-sm bg-background border border-border p-sm font-body text-body-sm text-on-surface placeholder:text-on-surface-muted focus:outline-none focus:border-terracotta resize-none"
              />
              <button
                type="button"
                disabled={isSubmitting || !draft.trim()}
                onClick={handleSave}
                className="w-full px-md py-xs rounded-full bg-terracotta-deep text-on-terracotta-deep font-label text-label-sm disabled:opacity-50 cursor-pointer"
              >
                {isSubmitting ? 'Saving…' : 'Seal My View'}
              </button>
            </div>
          )}
        </article>

        {/* Right Card: Your View (Blind-Reveal Lock State) */}
        <article className="bg-surface border border-border rounded-card p-md flex flex-col gap-sm h-full relative overflow-hidden min-h-[150px]">
          <div className="flex items-center gap-sm relative z-10">
            <div className="w-7 h-7 rounded-full overflow-hidden border border-border bg-surface-subtle shrink-0 flex items-center justify-center">
              {partnerProfile?.avatar_url ? (
                <img
                  src={partnerProfile.avatar_url}
                  alt={partnerName}
                  className="w-full h-full object-cover"
                />
              ) : (
                <span className="font-label text-label-sm text-on-surface-muted">
                  {partnerName[0]}
                </span>
              )}
            </div>
            <span className="font-label text-label-md text-on-surface">Your View</span>
          </div>

          {partnerReflection && myReflection ? (
            <p className="font-body text-body-sm text-on-surface-muted text-pretty">
              {partnerReflection.body}
            </p>
          ) : (
            <>
              <p
                aria-hidden="true"
                className="font-body text-body-sm text-on-surface-muted blur-[4px] select-none"
              >
                Watching you sketch little raindrop doodles in the margin while humming along.
              </p>

              <div className="absolute inset-0 top-10 bg-surface/80 backdrop-blur-[2px] px-md pb-md flex flex-col items-center justify-center text-center gap-sm">
                <div className="w-8 h-8 rounded-full bg-terracotta-tint text-terracotta-deep flex items-center justify-center border border-terracotta/20">
                  <Lock className="w-4 h-4" strokeWidth={1.75} />
                </div>
                <span className="font-label text-label-sm text-on-surface-muted text-pretty">
                  {partnerHasWritten
                    ? `Write your view to unlock ${partnerName}'s reflection`
                    : `Waiting for ${partnerName}'s reflection`}
                </span>
                {!partnerHasWritten && (
                  <button
                    type="button"
                    disabled={nudged}
                    onClick={() => setNudged(true)}
                    className="px-md py-xs rounded-full bg-terracotta-deep text-on-terracotta-deep transition-opacity duration-150 active:opacity-90 disabled:opacity-75 cursor-pointer"
                  >
                    <span className="font-label text-label-sm text-on-terracotta-deep whitespace-nowrap">
                      {nudged ? 'Nudged!' : `Nudge ${partnerName}`}
                    </span>
                  </button>
                )}
              </div>
            </>
          )}
        </article>
      </div>
    </section>
  )
}

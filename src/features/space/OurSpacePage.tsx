import { useMemo, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import {
  BookOpen,
  Bookmark,
  CalendarCheck,
  Grid,
  HeartHandshake,
  Lock,
  Settings,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
} from 'lucide-react'
import { Link } from 'react-router'
import { AppShell } from '@/components/layout/AppShell'
import { useAuth } from '@/features/auth/useAuth'
import { useDays, useProfiles } from '@/features/days/useDays'
import { useWishes } from '@/features/wishes/useWishes'
import { optimizeCloudinaryUrl } from '@/lib/cloudinary'
import { supabase } from '@/lib/supabase'
import { cn } from '@/lib/utils'

function computeDaysTogether(startDateStr?: string): number {
  if (!startDateStr) return 1
  const start = new Date(`${startDateStr}T00:00:00`)
  const now = new Date()
  const diff = Math.floor((now.getTime() - start.getTime()) / (1000 * 60 * 60 * 24))
  return Math.max(1, diff + 1)
}

export function OurSpacePage() {
  const { user } = useAuth()
  const { data: profiles = [] } = useProfiles()
  const { data: days = [] } = useDays()
  const { data: wishes = [] } = useWishes()
  const [viewMode, setViewMode] = useState<'me' | 'partner'>('me')
  const [galleryTab, setGalleryTab] = useState<'posts' | 'saved'>('posts')

  const { data: lockedSecretsCount = 0 } = useQuery({
    queryKey: ['secrets-locked-count'],
    queryFn: async () => {
      const { data, error } = await supabase.rpc('get_locked_secrets_metadata')
      if (error) return 0
      return (data ?? []).length
    },
  })

  const myProfile = profiles.find((p) => p.id === user?.id) ?? profiles[0]
  const partnerProfile = profiles.find((p) => p.id !== myProfile?.id) ?? profiles[1]
  const viewedProfile = viewMode === 'me' ? myProfile : partnerProfile ?? myProfile

  const authoredDays = useMemo(() => {
    if (!viewedProfile) return []
    return days.filter((d) => d.author_id === viewedProfile.id)
  }, [days, viewedProfile])

  const uniquePlaces = useMemo(() => {
    const set = new Set(authoredDays.map((d) => d.location_name).filter(Boolean))
    return set.size
  }, [authoredDays])

  const daysTogether = computeDaysTogether(myProfile?.relationship_start_date)

  const galleryItems = useMemo(() => {
    const sourceDays =
      galleryTab === 'saved' ? days.filter((d) => d.is_bookmarked) : authoredDays
    return sourceDays.flatMap((d) =>
      d.media.map((m) => ({
        id: m.id,
        dayId: d.id,
        url: m.thumbnail_url || m.url,
        alt: m.caption || d.title,
      })),
    )
  }, [days, authoredDays, galleryTab])

  return (
    <AppShell>
      {/* Top App Bar with Personal Profile Switcher */}
      <header className="sticky top-0 z-30 bg-background/95 border-b border-border px-lg py-md flex items-center justify-between gap-sm">
        <div className="flex items-center gap-xs min-w-0">
          <span className="font-title text-title-sm text-on-surface truncate">
            {viewedProfile?.handle || '@agape'}
          </span>
          <span className="w-1.5 h-1.5 rounded-full bg-terracotta shrink-0" aria-hidden="true" />
        </div>

        {myProfile && partnerProfile && (
          <div
            role="tablist"
            aria-label="Switch profile"
            className="inline-flex items-center p-0.5 rounded-full bg-surface-subtle border border-border"
          >
            <button
              type="button"
              role="tab"
              aria-selected={viewMode === 'me'}
              onClick={() => setViewMode('me')}
              className={cn(
                'px-sm py-0.5 rounded-full font-label text-label-sm transition-colors cursor-pointer',
                viewMode === 'me'
                  ? 'bg-surface text-on-surface shadow-sm'
                  : 'text-on-surface-muted hover:text-on-surface',
              )}
            >
              {myProfile.display_name}
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={viewMode === 'partner'}
              onClick={() => setViewMode('partner')}
              className={cn(
                'px-sm py-0.5 rounded-full font-label text-label-sm transition-colors cursor-pointer',
                viewMode === 'partner'
                  ? 'bg-surface text-on-surface shadow-sm'
                  : 'text-on-surface-muted hover:text-on-surface',
              )}
            >
              {partnerProfile.display_name}
            </button>
          </div>
        )}

        <Link
          to="/settings"
          aria-label="Open settings"
          className="inline-flex items-center justify-center w-9 h-9 rounded-full text-on-surface hover:bg-surface-subtle transition-colors duration-150 shrink-0"
        >
          <Settings className="w-5 h-5" strokeWidth={1.75} />
        </Link>
      </header>

      {/* Main Personal Profile Content */}
      <main className="flex-1 px-lg pt-lg pb-28 flex flex-col gap-xl">
        <section aria-label="Personal profile" className="flex flex-col items-center text-center gap-md">
          <div className="w-20 h-20 rounded-full overflow-hidden ring-2 ring-terracotta/40 border-2 border-background bg-surface-subtle flex items-center justify-center">
            {viewedProfile?.avatar_url ? (
              <img
                src={viewedProfile.avatar_url}
                alt={viewedProfile.display_name}
                className="w-full h-full object-cover"
              />
            ) : (
              <span className="font-headline text-headline-lg text-terracotta-deep">
                {(viewedProfile?.display_name ?? 'A')[0]}
              </span>
            )}
          </div>

          <div className="flex flex-col items-center gap-xs max-w-xs">
            <h1 className="font-headline text-headline-lg text-on-surface">
              {viewedProfile?.display_name ?? 'My Space'}
            </h1>
            <span className="px-md py-0.5 rounded-full bg-terracotta-tint text-terracotta-deep border border-terracotta/25 font-label text-label-sm">
              {viewedProfile?.status_text || 'Thinking of you'}
            </span>
            <p className="font-body text-body-sm text-on-surface-muted text-pretty mt-xs">
              {viewedProfile?.bio || 'Personal memories, favorite spots & quiet thoughts.'}
            </p>
          </div>

          {/* 3-Column Personal Stats Bar */}
          <div className="w-full bg-surface border border-border rounded-card py-md grid grid-cols-3 divide-x divide-border">
            <div className="flex flex-col items-center gap-0.5 px-xs">
              <span className="font-headline text-headline-md text-on-surface tabular-nums">
                {authoredDays.length}
              </span>
              <span className="font-label text-label-sm text-on-surface-muted">Memories</span>
            </div>
            <div className="flex flex-col items-center gap-0.5 px-xs">
              <span className="font-headline text-headline-md text-on-surface tabular-nums">
                {uniquePlaces}
              </span>
              <span className="font-label text-label-sm text-on-surface-muted">Places</span>
            </div>
            <div className="flex flex-col items-center gap-0.5 px-xs">
              <span className="font-headline text-headline-md text-terracotta-deep tabular-nums">
                {daysTogether}
              </span>
              <span className="font-label text-label-sm text-on-surface-muted">Days Together</span>
            </div>
          </div>
        </section>

        {/* Quick Access Bento Grid */}
        <section aria-label="Dedicated spaces" className="grid grid-cols-2 gap-sm items-stretch">
          <Link
            to="/notion"
            className="bg-surface border border-border rounded-card p-md flex flex-col justify-between gap-md h-full hover:bg-terracotta-tint/40 transition-colors duration-150"
          >
            <div className="flex items-center justify-between gap-xs">
              <span className="w-8 h-8 rounded-sm bg-terracotta-tint text-terracotta-deep flex items-center justify-center shrink-0">
                <BookOpen className="w-4 h-4" strokeWidth={1.75} />
              </span>
              <span className="font-label text-label-sm text-on-surface-muted">Workspace</span>
            </div>
            <div className="flex flex-col gap-0.5">
              <h2 className="font-title text-title-sm text-on-surface">Our Notion</h2>
              <span className="font-label text-label-sm text-on-surface-muted">Notes &amp; Study</span>
            </div>
          </Link>

          <Link
            to="/secrets"
            className="bg-surface border border-border rounded-card p-md flex flex-col justify-between gap-md h-full hover:bg-terracotta-tint/40 transition-colors duration-150"
          >
            <div className="flex items-center justify-between gap-xs">
              <span className="w-8 h-8 rounded-sm bg-terracotta-tint text-terracotta-deep flex items-center justify-center shrink-0">
                <Lock className="w-4 h-4" strokeWidth={1.75} />
              </span>
              <span className="px-sm py-0.5 rounded-full bg-terracotta-tint text-on-terracotta-tint border border-terracotta/25 font-label text-label-sm whitespace-nowrap tabular-nums">
                {lockedSecretsCount} Locked
              </span>
            </div>
            <div className="flex flex-col gap-0.5">
              <h2 className="font-title text-title-sm text-on-surface">Secrets</h2>
              <span className="font-label text-label-sm text-on-surface-muted">Time Capsules</span>
            </div>
          </Link>

          <Link
            to="/wishes"
            className="bg-surface border border-border rounded-card p-md flex flex-col justify-between gap-md h-full hover:bg-terracotta-tint/40 transition-colors duration-150"
          >
            <div className="flex items-center justify-between gap-xs">
              <span className="w-8 h-8 rounded-sm bg-background border border-border text-on-surface flex items-center justify-center shrink-0">
                <Sparkles className="w-4 h-4" strokeWidth={1.75} />
              </span>
              <span className="font-label text-label-sm text-on-surface-muted tabular-nums">
                {wishes.length} wishes
              </span>
            </div>
            <div className="flex flex-col gap-0.5">
              <h2 className="font-title text-title-sm text-on-surface">Wishes</h2>
              <span className="font-label text-label-sm text-on-surface-muted">Bucket List</span>
            </div>
          </Link>

          <Link
            to="/gratitude"
            className="bg-surface border border-border rounded-card p-md flex flex-col justify-between gap-md h-full hover:bg-terracotta-tint/40 transition-colors duration-150"
          >
            <div className="flex items-center justify-between gap-xs">
              <span className="w-8 h-8 rounded-sm bg-background border border-border text-on-surface flex items-center justify-center shrink-0">
                <HeartHandshake className="w-4 h-4" strokeWidth={1.75} />
              </span>
              <span className="font-label text-label-sm text-on-surface-muted">Notes</span>
            </div>
            <div className="flex flex-col gap-0.5">
              <h2 className="font-title text-title-sm text-on-surface">Gratitude</h2>
              <span className="font-label text-label-sm text-on-surface-muted">
                Daily Appreciation
              </span>
            </div>
          </Link>
        </section>

        {/* Our Covenant & Care (Rules, Problems, 30-Day Check-ins) */}
        <section aria-label="Our Covenant and Care" className="grid grid-cols-3 gap-sm">
          <Link
            to="/rules"
            className="bg-surface border border-terracotta/25 rounded-card p-md flex flex-col gap-xs hover:bg-terracotta-tint/40 transition-colors duration-150"
          >
            <span className="w-8 h-8 rounded-sm bg-terracotta-tint text-terracotta-deep flex items-center justify-center">
              <ShieldCheck className="w-4 h-4" strokeWidth={1.75} />
            </span>
            <h2 className="font-title text-title-sm text-on-surface">Our Rules</h2>
            <span className="font-label text-label-sm text-on-surface-muted">10 Agreements</span>
          </Link>

          <Link
            to="/problems"
            className="bg-surface border border-mood-ochre/25 rounded-card p-md flex flex-col gap-xs hover:bg-mood-ochre-tint/40 transition-colors duration-150"
          >
            <span className="w-8 h-8 rounded-sm bg-mood-ochre-tint text-mood-ochre flex items-center justify-center">
              <ShieldAlert className="w-4 h-4" strokeWidth={1.75} />
            </span>
            <h2 className="font-title text-title-sm text-on-surface">Problems</h2>
            <span className="font-label text-label-sm text-on-surface-muted">Vent &amp; Repair</span>
          </Link>

          <Link
            to="/check-ins"
            className="bg-surface border border-mood-sage/25 rounded-card p-md flex flex-col gap-xs hover:bg-mood-sage-tint/40 transition-colors duration-150"
          >
            <span className="w-8 h-8 rounded-sm bg-mood-sage-tint text-mood-sage flex items-center justify-center">
              <CalendarCheck className="w-4 h-4" strokeWidth={1.75} />
            </span>
            <h2 className="font-title text-title-sm text-on-surface">Check-ins</h2>
            <span className="font-label text-label-sm text-on-surface-muted">Every 30 Days</span>
          </Link>
        </section>

        {/* Secondary Spaces Quick Links */}
        <section aria-label="More spaces" className="-mx-lg px-lg flex items-center gap-xs overflow-x-auto no-scrollbar">
          {[
            { to: '/letters', label: 'Letters' },
            { to: '/archive', label: 'Little Archive' },
            { to: '/details', label: 'Little Details' },
            { to: '/soundtrack', label: 'Soundtrack' },
            { to: '/events', label: 'Events' },
            { to: '/calendar', label: 'Calendar' },
            { to: '/stats', label: 'Stats' },
          ].map((item) => (
            <Link
              key={item.to}
              to={item.to}
              className="px-md py-xs rounded-full bg-surface border border-border font-label text-label-sm text-on-surface hover:bg-terracotta-tint hover:text-terracotta-deep whitespace-nowrap transition-colors duration-150 shrink-0"
            >
              {item.label}
            </Link>
          ))}
        </section>

        {/* Personal Memories Photo Grid */}
        <section aria-label="Personal memories gallery" className="flex flex-col gap-md">
          <div className="grid grid-cols-2 border-b border-border" role="tablist" aria-label="Gallery view">
            <button
              type="button"
              role="tab"
              aria-selected={galleryTab === 'posts'}
              onClick={() => setGalleryTab('posts')}
              className={cn(
                'pb-sm flex items-center justify-center gap-xs border-b-2 font-label text-label-md transition-colors duration-150 cursor-pointer',
                galleryTab === 'posts'
                  ? 'border-terracotta text-terracotta-deep'
                  : 'border-transparent text-on-surface-muted hover:text-on-surface',
              )}
            >
              <Grid className="w-4 h-4" strokeWidth={1.75} />
              <span>{viewedProfile?.display_name}&apos;s Posts</span>
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={galleryTab === 'saved'}
              onClick={() => setGalleryTab('saved')}
              className={cn(
                'pb-sm flex items-center justify-center gap-xs border-b-2 font-label text-label-md transition-colors duration-150 cursor-pointer',
                galleryTab === 'saved'
                  ? 'border-terracotta text-terracotta-deep'
                  : 'border-transparent text-on-surface-muted hover:text-on-surface',
              )}
            >
              <Bookmark className="w-4 h-4" strokeWidth={1.75} />
              <span>Saved</span>
            </button>
          </div>

          {galleryItems.length === 0 ? (
            <div className="bg-surface border border-border rounded-card p-xl text-center">
              <p className="font-body text-body-sm text-on-surface-muted">
                {galleryTab === 'saved'
                  ? 'No bookmarked memories yet.'
                  : `No memories posted by ${viewedProfile?.display_name ?? 'this user'} yet.`}
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-3 gap-xs">
              {galleryItems.map((item) => (
                <Link
                  key={item.id}
                  to={`/days/${item.dayId}`}
                  className="aspect-square rounded-sm overflow-hidden bg-surface-subtle border border-border"
                >
                  <img
                    src={optimizeCloudinaryUrl(item.url, 400)}
                    alt={item.alt}
                    className="w-full h-full object-cover"
                  />
                </Link>
              ))}
            </div>
          )}
        </section>
      </main>
    </AppShell>
  )
}

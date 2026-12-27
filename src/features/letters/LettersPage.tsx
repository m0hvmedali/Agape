import { useMemo, useState } from 'react'
import { ArrowLeft, Lock, Mail, Plus, Stamp, X } from 'lucide-react'
import { Link } from 'react-router'
import { AppShell } from '@/components/layout/AppShell'
import { useAuth } from '@/features/auth/useAuth'
import { LetterComposerModal } from '@/features/letters/components/LetterComposerModal'
import { useCreateLetter, useLetters, useMarkLetterRead } from '@/features/letters/useLetters'
import { cn } from '@/lib/utils'
import type { Letter } from '@/types/database'

type LetterTab = 'inbox' | 'written' | 'sealed'

function formatUnlockDate(iso: string): string {
  return new Date(iso).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  })
}

export function LettersPage() {
  const { user } = useAuth()
  const { data, isLoading } = useLetters()
  const createLetter = useCreateLetter()
  const markRead = useMarkLetterRead()

  const [activeTab, setActiveTab] = useState<LetterTab>('inbox')
  const [composerOpen, setComposerOpen] = useState(false)
  const [selectedLetter, setSelectedLetter] = useState<Letter | null>(null)

  const { inboxLetters, writtenLetters, sealedItems } = useMemo(() => {
    const allLetters = data?.letters ?? []
    const lockedPartner = data?.lockedPartnerLetters ?? []
    const now = Date.now()

    const inbox = allLetters.filter((l) => l.author_id !== user?.id)
    const written = allLetters.filter((l) => l.author_id === user?.id)
    const ownScheduled = written.filter(
      (l) => l.unlock_at && new Date(l.unlock_at).getTime() > now,
    )

    return {
      inboxLetters: inbox,
      writtenLetters: written,
      sealedItems: [
        ...lockedPartner.map((m) => ({
          id: m.id,
          title: m.title,
          unlockAt: m.unlock_at,
          isFromPartner: true,
        })),
        ...ownScheduled.map((l) => ({
          id: l.id,
          title: l.title,
          unlockAt: l.unlock_at as string,
          isFromPartner: false,
        })),
      ],
    }
  }, [data, user?.id])

  const openLetter = (letter: Letter) => {
    setSelectedLetter(letter)
    if (letter.author_id !== user?.id && !letter.read_at) {
      markRead.mutate(letter.id)
    }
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
            <h1 className="font-headline text-headline-md text-on-surface truncate">Letters</h1>
          </div>

          <button
            type="button"
            onClick={() => setComposerOpen(true)}
            className="inline-flex items-center gap-xs px-md py-sm rounded-full bg-terracotta-deep text-on-terracotta-deep font-label text-label-md whitespace-nowrap shrink-0 hover:bg-terracotta transition-colors duration-150 cursor-pointer"
          >
            <Plus className="w-4 h-4" strokeWidth={2} />
            <span>Write Letter</span>
          </button>
        </div>

        <div
          role="tablist"
          aria-label="Letter categories"
          className="grid grid-cols-3 gap-xs p-xs rounded-full bg-surface-subtle border border-border"
        >
          {(
            [
              { key: 'inbox', label: 'Inbox' },
              { key: 'written', label: 'Written' },
              { key: 'sealed', label: `Sealed (${sealedItems.length})` },
            ] as const
          ).map((tab) => {
            const active = activeTab === tab.key
            return (
              <button
                key={tab.key}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setActiveTab(tab.key)}
                className={cn(
                  'px-sm py-xs rounded-full font-label text-label-sm whitespace-nowrap transition-colors duration-150 cursor-pointer',
                  active
                    ? 'bg-surface text-on-surface shadow-sm'
                    : 'text-on-surface-muted hover:text-on-surface',
                )}
              >
                {tab.label}
              </button>
            )
          })}
        </div>
      </header>

      <main className="flex-1 px-lg py-lg pb-16 flex flex-col gap-md">
        {isLoading ? (
          <p className="font-body text-body-sm text-on-surface-muted text-center py-2xl">
            Opening mailbox…
          </p>
        ) : activeTab === 'sealed' ? (
          sealedItems.length === 0 ? (
            <div className="bg-surface border border-border rounded-card p-2xl text-center flex flex-col items-center gap-sm">
              <Lock className="w-6 h-6 text-terracotta-deep" strokeWidth={1.75} />
              <p className="font-title text-title-sm text-on-surface">No sealed envelopes</p>
              <p className="font-body text-body-sm text-on-surface-muted">
                Schedule a letter for a future date to keep it sealed until then.
              </p>
            </div>
          ) : (
            sealedItems.map((item) => (
              <article
                key={item.id}
                className="book-paper bg-book-page border border-border rounded-card p-lg flex items-center justify-between gap-md"
              >
                <div className="flex items-center gap-md min-w-0">
                  <span className="w-10 h-10 rounded-full bg-terracotta-tint border border-terracotta/25 text-terracotta-deep flex items-center justify-center shrink-0">
                    <Lock className="w-4 h-4" strokeWidth={1.75} />
                  </span>
                  <div className="flex flex-col min-w-0">
                    <h2 className="font-title text-title-sm text-on-surface truncate">
                      {item.title}
                    </h2>
                    <span className="font-label text-label-sm text-on-surface-muted tabular-nums">
                      {item.isFromPartner ? 'From partner · ' : 'Scheduled · '}
                      Unlocks {formatUnlockDate(item.unlockAt)}
                    </span>
                  </div>
                </div>
                <span className="px-sm py-0.5 rounded-full bg-terracotta-tint text-terracotta-deep border border-terracotta/25 font-label text-label-sm shrink-0">
                  Sealed
                </span>
              </article>
            ))
          )
        ) : (activeTab === 'inbox' ? inboxLetters : writtenLetters).length === 0 ? (
          <div className="bg-surface border border-border rounded-card p-2xl text-center flex flex-col items-center gap-sm">
            <Mail className="w-6 h-6 text-terracotta-deep" strokeWidth={1.75} />
            <p className="font-title text-title-sm text-on-surface">
              {activeTab === 'inbox' ? 'No letters received yet' : 'No letters written yet'}
            </p>
            <p className="font-body text-body-sm text-on-surface-muted">
              Write a quiet note for today or seal one for a future milestone.
            </p>
          </div>
        ) : (
          (activeTab === 'inbox' ? inboxLetters : writtenLetters).map((letter) => (
            <button
              key={letter.id}
              type="button"
              onClick={() => openLetter(letter)}
              className="book-paper bg-book-page border border-border rounded-card p-lg text-left flex items-center justify-between gap-md hover:bg-terracotta-tint/30 transition-colors duration-150 cursor-pointer"
            >
              <div className="flex flex-col gap-xs min-w-0">
                <span className="font-label text-label-sm text-on-surface-muted tabular-nums">
                  {formatUnlockDate(letter.created_at)}
                </span>
                <h2 className="font-editorial text-headline-md text-on-surface truncate">
                  {letter.title}
                </h2>
                <p className="font-body text-body-sm text-on-surface-muted line-clamp-1">
                  {letter.body}
                </p>
              </div>
              <span className="w-9 h-9 rounded-full bg-terracotta-deep text-on-terracotta-deep flex items-center justify-center shrink-0">
                <Stamp className="w-4 h-4" strokeWidth={1.75} />
              </span>
            </button>
          ))
        )}
      </main>

      {/* Full Letter Reader Modal */}
      {selectedLetter && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={selectedLetter.title}
          className="fixed inset-0 z-50 bg-on-surface/40 flex items-center justify-center px-lg"
        >
          <article className="w-full max-w-[360px] book-paper bg-book-page border border-border rounded-card p-xl flex flex-col gap-lg max-h-[80vh] overflow-y-auto">
            <div className="flex items-start justify-between gap-md">
              <div className="flex flex-col gap-xs">
                <span className="font-label text-label-sm text-terracotta-deep uppercase tracking-wider tabular-nums">
                  {formatUnlockDate(selectedLetter.created_at)}
                </span>
                <h2 className="font-editorial text-editorial-lg text-on-surface">
                  {selectedLetter.title}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setSelectedLetter(null)}
                aria-label="Close letter"
                className="w-8 h-8 rounded-full bg-surface border border-border flex items-center justify-center text-on-surface cursor-pointer"
              >
                <X className="w-4 h-4" strokeWidth={1.75} />
              </button>
            </div>
            <p className="font-body text-body-md text-on-surface whitespace-pre-line text-pretty">
              {selectedLetter.body}
            </p>
          </article>
        </div>
      )}

      <LetterComposerModal
        open={composerOpen}
        onClose={() => setComposerOpen(false)}
        isSubmitting={createLetter.isPending}
        onSubmit={async ({ title, body, unlockAt }) => {
          if (!user) return
          await createLetter.mutateAsync({
            authorId: user.id,
            title,
            body,
            unlockAt,
          })
        }}
      />
    </AppShell>
  )
}

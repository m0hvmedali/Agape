import { useState, type FormEvent } from 'react'
import { Calendar, Lock, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { cn } from '@/lib/utils'

interface LetterComposerModalProps {
  open: boolean
  onClose: () => void
  onSubmit: (payload: {
    title: string
    body: string
    unlockAt: string | null
  }) => Promise<void>
  isSubmitting: boolean
}

export function LetterComposerModal({
  open,
  onClose,
  onSubmit,
  isSubmitting,
}: LetterComposerModalProps) {
  const [title, setTitle] = useState('')
  const [body, setBody] = useState('')
  const [scheduleUnlock, setScheduleUnlock] = useState(false)
  const [unlockLocal, setUnlockLocal] = useState('')
  const [error, setError] = useState<string | null>(null)

  if (!open) return null

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setError(null)
    if (!title.trim() || !body.trim()) {
      setError('Please add both a title and a letter message.')
      return
    }
    if (scheduleUnlock && !unlockLocal) {
      setError('Choose a future date & time to seal this letter.')
      return
    }

    try {
      await onSubmit({
        title,
        body,
        unlockAt: scheduleUnlock && unlockLocal ? new Date(unlockLocal).toISOString() : null,
      })
      setTitle('')
      setBody('')
      setScheduleUnlock(false)
      setUnlockLocal('')
      onClose()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not send letter')
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Write a Letter"
      className="fixed inset-0 z-50 bg-on-surface/40 flex justify-center"
    >
      <div className="w-full max-w-[390px] bg-background rounded-t-lg border-t border-x border-border mt-lg flex flex-col overflow-hidden">
        <header className="px-lg pt-sm pb-md border-b border-border flex flex-col gap-md">
          <div className="flex justify-center">
            <span className="w-10 h-1 rounded-full bg-border" aria-hidden="true" />
          </div>
          <div className="flex items-center justify-between">
            <h2 className="font-headline text-headline-md text-on-surface">Write a Letter</h2>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close letter composer"
              className="w-9 h-9 rounded-full bg-surface border border-border flex items-center justify-center text-on-surface hover:bg-surface-subtle cursor-pointer"
            >
              <X className="w-4 h-4" strokeWidth={1.75} />
            </button>
          </div>
        </header>

        <form onSubmit={handleSubmit} className="flex-1 px-lg py-lg flex flex-col gap-lg overflow-y-auto">
          <div className="flex flex-col gap-xs">
            <label htmlFor="letter-title" className="font-label text-label-md text-on-surface">
              Title
            </label>
            <Input
              id="letter-title"
              placeholder="For a rainy afternoon…"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
            />
          </div>

          <div className="flex flex-col gap-xs">
            <label htmlFor="letter-body" className="font-label text-label-md text-on-surface">
              Your Letter
            </label>
            <textarea
              id="letter-body"
              rows={7}
              value={body}
              onChange={(e) => setBody(e.target.value)}
              placeholder="Write something from the heart…"
              className="w-full rounded-card bg-book-page border border-border px-lg py-md font-body text-body-md text-on-surface placeholder:text-on-surface-muted focus:outline-none focus:border-terracotta focus:ring-1 focus:ring-terracotta resize-none"
            />
          </div>

          <div className="bg-surface border border-border rounded-card p-lg flex flex-col gap-md">
            <div className="flex items-center justify-between gap-md">
              <div className="flex items-center gap-sm">
                <span className="w-8 h-8 rounded-full bg-terracotta-tint text-terracotta-deep flex items-center justify-center">
                  <Lock className="w-4 h-4" strokeWidth={1.75} />
                </span>
                <div className="flex flex-col">
                  <span className="font-title text-title-sm text-on-surface">
                    Schedule Time-Lock
                  </span>
                  <span className="font-body text-body-sm text-on-surface-muted">
                    Sealed until the unlock date
                  </span>
                </div>
              </div>

              <button
                type="button"
                role="switch"
                aria-checked={scheduleUnlock}
                aria-label="Schedule time-lock"
                onClick={() => setScheduleUnlock((p) => !p)}
                className={cn(
                  'relative inline-flex h-7 w-12 shrink-0 cursor-pointer rounded-full p-0.5 transition-colors duration-150',
                  scheduleUnlock ? 'bg-terracotta' : 'bg-border',
                )}
              >
                <span
                  className={cn(
                    'pointer-events-none inline-block h-6 w-6 rounded-full bg-surface shadow-sm transition-transform duration-150',
                    scheduleUnlock ? 'translate-x-5' : 'translate-x-0',
                  )}
                />
              </button>
            </div>

            {scheduleUnlock && (
              <div className="flex items-center gap-sm pt-xs border-t border-border">
                <Calendar className="w-4 h-4 text-terracotta-deep shrink-0" strokeWidth={1.75} />
                <input
                  type="datetime-local"
                  value={unlockLocal}
                  onChange={(e) => setUnlockLocal(e.target.value)}
                  className="w-full rounded-sm bg-background border border-border px-md py-xs font-body text-body-sm text-on-surface"
                />
              </div>
            )}
          </div>

          {error && (
            <p role="alert" className="font-body text-body-sm text-error">
              {error}
            </p>
          )}

          <Button type="submit" disabled={isSubmitting} className="w-full mt-auto">
            {isSubmitting ? 'Sealing…' : 'Seal & Send Letter'}
          </Button>
        </form>
      </div>
    </div>
  )
}

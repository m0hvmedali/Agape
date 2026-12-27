import { useRef, useState } from 'react'
import { HeartPulse, Paperclip, Send, Sparkles, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { useSendLovePing } from '@/features/love-ping/useLovePing'
import { useUiStore } from '@/stores/useUiStore'

export function LovePingSheet() {
  const { lovePingOpen, closeLovePing } = useUiStore()
  const sendLovePing = useSendLovePing()
  const fileInputRef = useRef<HTMLInputElement | null>(null)

  const [message, setMessage] = useState('')
  const [file, setFile] = useState<File | null>(null)
  const [statusMsg, setStatusMsg] = useState<string | null>(null)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)

  if (!lovePingOpen) return null

  const resetAndClose = () => {
    setMessage('')
    setFile(null)
    setStatusMsg(null)
    setErrorMsg(null)
    if (fileInputRef.current) fileInputRef.current.value = ''
    closeLovePing()
  }

  const handleSend = async (useRandomPrompt = false) => {
    setErrorMsg(null)
    setStatusMsg(null)

    try {
      const res = await sendLovePing.mutateAsync(
        useRandomPrompt ? {} : { message, file },
      )
      if (res?.deliveredViaTelegram) {
        setStatusMsg('Delivered via Telegram ❤️')
      } else {
        setStatusMsg(
          res?.telegramError
            ? `Saved in app (Telegram error: ${res.telegramError})`
            : 'Saved in app — add Telegram Bot secrets in Supabase to deliver on Telegram.',
        )
      }
      setMessage('')
      setFile(null)
      if (fileInputRef.current) fileInputRef.current.value = ''
      setTimeout(() => {
        setStatusMsg(null)
        closeLovePing()
      }, 1400)
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Could not send Love Ping')
    }
  }

  const canSendCustom = Boolean(message.trim() || file)

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Send via Telegram"
      className="fixed inset-0 z-50 bg-on-surface/40 flex items-end justify-center"
    >
      <div className="w-full max-w-[390px] bg-background rounded-t-lg border-t border-x border-border flex flex-col overflow-hidden">
        <header className="px-lg pt-sm pb-md border-b border-border flex flex-col gap-sm">
          <div className="flex justify-center">
            <span className="w-10 h-1 rounded-full bg-border" aria-hidden="true" />
          </div>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-xs">
              <HeartPulse className="w-5 h-5 text-terracotta" strokeWidth={2} />
              <h2 className="font-headline text-headline-md text-on-surface">
                Send via Telegram ❤️
              </h2>
            </div>
            <button
              type="button"
              onClick={resetAndClose}
              aria-label="Close Telegram sender"
              className="w-9 h-9 rounded-full bg-surface border border-border flex items-center justify-center text-on-surface cursor-pointer"
            >
              <X className="w-4 h-4" strokeWidth={1.75} />
            </button>
          </div>
        </header>

        <div className="p-lg flex flex-col gap-md">
          <div className="flex flex-col gap-xs">
            <label htmlFor="tg-message" className="font-label text-label-md text-on-surface">
              Your Message
            </label>
            <textarea
              id="tg-message"
              rows={3}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="اكتب الرسالة اللي هتوصلها على تليجرام..."
              className="w-full rounded-card bg-surface border border-border px-lg py-md font-body text-body-md text-on-surface placeholder:text-on-surface-muted focus:outline-none focus:border-terracotta focus:ring-1 focus:ring-terracotta resize-none"
            />
          </div>

          <input
            ref={fileInputRef}
            type="file"
            accept="image/*,video/*,audio/*,.pdf,.doc,.docx,.txt,.zip"
            className="hidden"
            onChange={(e) => {
              const selected = e.target.files?.[0] ?? null
              setFile(selected)
              setErrorMsg(null)
            }}
          />

          {file ? (
            <div className="rounded-card border border-terracotta/40 bg-terracotta-tint/40 px-md py-sm flex items-center justify-between gap-sm">
              <div className="flex items-center gap-sm min-w-0">
                <Paperclip className="w-4 h-4 text-terracotta-deep shrink-0" strokeWidth={1.75} />
                <div className="flex flex-col min-w-0">
                  <span className="font-body text-body-sm text-on-surface truncate">
                    {file.name}
                  </span>
                  <span className="font-label text-label-sm text-on-surface-muted tabular-nums">
                    {(file.size / (1024 * 1024)).toFixed(2)} MB
                  </span>
                </div>
              </div>
              <button
                type="button"
                aria-label="Remove attachment"
                onClick={() => {
                  setFile(null)
                  if (fileInputRef.current) fileInputRef.current.value = ''
                }}
                className="w-7 h-7 rounded-full bg-surface border border-border flex items-center justify-center shrink-0 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" strokeWidth={1.75} />
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="w-full rounded-card border border-dashed border-terracotta/45 bg-terracotta-tint/40 hover:bg-terracotta-tint px-md py-md flex items-center justify-center gap-sm text-terracotta-deep font-label text-label-md transition-colors duration-150 cursor-pointer"
            >
              <Paperclip className="w-4 h-4" strokeWidth={1.75} />
              <span>Attach photo, audio, video, or file</span>
            </button>
          )}

          {statusMsg && (
            <p className="font-body text-body-sm text-terracotta-deep text-center">
              {statusMsg}
            </p>
          )}

          {errorMsg && (
            <p role="alert" className="font-body text-body-sm text-error text-center">
              {errorMsg}
            </p>
          )}

          <div className="flex items-center gap-sm pt-xs">
            <Button
              type="button"
              variant="secondary"
              disabled={sendLovePing.isPending}
              onClick={() => handleSend(true)}
              className="shrink-0"
            >
              <Sparkles className="w-4 h-4" strokeWidth={1.75} />
              <span>Random</span>
            </Button>

            <Button
              type="button"
              disabled={sendLovePing.isPending || !canSendCustom}
              onClick={() => handleSend(false)}
              className="flex-1"
            >
              <Send className="w-4 h-4" strokeWidth={1.75} />
              <span>{sendLovePing.isPending ? 'Uploading & Sending…' : 'Send to Telegram'}</span>
            </Button>
          </div>
        </div>
      </div>
    </div>
  )
}

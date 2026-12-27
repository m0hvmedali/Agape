import { useState } from 'react'
import { ExternalLink, Globe, Maximize2, X } from 'lucide-react'

export function extractFirstUrl(text?: string | null): string | null {
  if (!text) return null
  const match = text.match(/https?:\/\/[^\s<>"')]+/i)
  if (!match) return null
  return match[0].replace(/[.,!?;:]+$/, '')
}

interface WebsiteFrameCardProps {
  url: string
  title?: string
}

export function WebsiteFrameCard({ url, title }: WebsiteFrameCardProps) {
  const [open, setOpen] = useState(false)

  let hostname = url
  try {
    hostname = new URL(url).hostname.replace(/^www\./, '')
  } catch {
    // Keep raw url fallback
  }

  return (
    <>
      <div className="relative w-full aspect-[4/5] rounded-card overflow-hidden border border-border bg-surface-subtle shadow-sm group">
        {/* Live Scaled Website Preview */}
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          <iframe
            src={url}
            title={title || hostname}
            loading="lazy"
            sandbox="allow-scripts allow-same-origin allow-forms allow-popups"
            className="w-[200%] h-[200%] origin-top-left scale-50 border-0 bg-surface"
          />
        </div>

        {/* Clickable Fullscreen Trigger Overlay */}
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label="Open website fullscreen"
          className="absolute inset-0 w-full h-full flex flex-col justify-end p-md bg-gradient-to-t from-on-surface/65 via-on-surface/10 to-transparent cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-terracotta"
        >
          <div className="w-full bg-surface/95 border border-border rounded-card px-md py-sm shadow-md flex items-center justify-between gap-sm">
            <div className="flex items-center gap-sm min-w-0">
              <span className="w-8 h-8 rounded-full bg-terracotta-tint text-terracotta-deep flex items-center justify-center shrink-0">
                <Globe className="w-4 h-4" strokeWidth={1.75} />
              </span>
              <div className="flex flex-col items-start min-w-0">
                <span className="font-title text-title-sm text-on-surface truncate max-w-full">
                  {title || hostname}
                </span>
                <span className="font-label text-label-sm text-terracotta-deep truncate max-w-full">
                  {hostname} · اضغط لفتح الموقع كامل
                </span>
              </div>
            </div>

            <span className="w-8 h-8 rounded-full bg-terracotta-deep text-on-terracotta-deep flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
              <Maximize2 className="w-4 h-4" strokeWidth={1.75} />
            </span>
          </div>
        </button>
      </div>

      {/* Full-Screen Embedded Website Viewer */}
      {open && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={title || hostname}
          style={{
            paddingTop: 'var(--safe-top)',
            paddingBottom: 'var(--safe-bottom)',
          }}
          className="fixed inset-0 z-50 bg-background flex flex-col"
        >
          <header className="px-lg py-sm bg-surface border-b border-border flex items-center justify-between gap-sm shrink-0">
            <div className="flex items-center gap-sm min-w-0">
              <span className="w-8 h-8 rounded-full bg-terracotta-tint text-terracotta-deep flex items-center justify-center shrink-0">
                <Globe className="w-4 h-4" strokeWidth={1.75} />
              </span>
              <div className="flex flex-col min-w-0">
                <span className="font-title text-title-sm text-on-surface truncate">
                  {title || hostname}
                </span>
                <span className="font-label text-label-sm text-on-surface-muted truncate">
                  {hostname}
                </span>
              </div>
            </div>

            <div className="flex items-center gap-xs shrink-0">
              <a
                href={url}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Open in external browser"
                className="w-9 h-9 rounded-full bg-surface-subtle border border-border flex items-center justify-center text-on-surface hover:text-terracotta-deep"
              >
                <ExternalLink className="w-4 h-4" strokeWidth={1.75} />
              </a>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close website viewer"
                className="w-9 h-9 rounded-full bg-terracotta-deep text-on-terracotta-deep flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" strokeWidth={2} />
              </button>
            </div>
          </header>

          <iframe
            src={url}
            title={title || hostname}
            className="w-full flex-1 border-0 bg-surface"
            allow="autoplay; fullscreen; clipboard-read; clipboard-write"
          />
        </div>
      )}
    </>
  )
}

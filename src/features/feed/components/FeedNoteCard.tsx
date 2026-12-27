import { ArrowUpRight, FileText } from 'lucide-react'
import { Link } from 'react-router'
import { optimizeCloudinaryUrl } from '@/lib/cloudinary'
import type { NotionPage, Profile } from '@/types/database'

interface TipTapNode {
  type?: string
  text?: string
  attrs?: { checked?: boolean }
  content?: TipTapNode[]
}

function extractNodeText(node: TipTapNode): string {
  if (typeof node.text === 'string') return node.text
  if (!Array.isArray(node.content)) return ''
  return node.content.map(extractNodeText).join('')
}

function extractTipTapPreview(blocks: unknown): string {
  if (!blocks || typeof blocks !== 'object') return ''
  const root = blocks as TipTapNode
  if (!Array.isArray(root.content)) return ''

  const lines: string[] = []
  const visit = (nodes: TipTapNode[]) => {
    for (const node of nodes) {
      if (node.type === 'taskItem') {
        const prefix = node.attrs?.checked ? '☑ ' : '☐ '
        const text = extractNodeText(node).trim()
        if (text) lines.push(`${prefix}${text}`)
      } else if (node.type === 'listItem') {
        const text = extractNodeText(node).trim()
        if (text) lines.push(`• ${text}`)
      } else if (
        node.type === 'paragraph' ||
        node.type === 'heading' ||
        node.type === 'blockquote'
      ) {
        const text = extractNodeText(node).trim()
        if (text) lines.push(text)
      } else if (Array.isArray(node.content)) {
        visit(node.content)
      }
    }
  }

  visit(root.content)
  return lines.join('\n')
}

interface FeedNoteCardProps {
  page: NotionPage
  profiles: Profile[]
}

export function FeedNoteCard({ page, profiles }: FeedNoteCardProps) {
  const authorId = page.last_edited_by || page.author_id
  const author = profiles.find((p) => p.id === authorId) ?? profiles[0]
  const preview = extractTipTapPreview(page.blocks)

  return (
    <article className="bg-surface border border-border rounded-card overflow-hidden flex flex-col">
      {/* Author Header */}
      <div className="px-lg py-md flex items-center justify-between gap-sm">
        <div className="flex items-center gap-sm min-w-0">
          {author?.avatar_url ? (
            <img
              src={optimizeCloudinaryUrl(author.avatar_url, 80)}
              alt={author.display_name}
              className="w-9 h-9 rounded-full object-cover border border-border shrink-0"
            />
          ) : (
            <div className="w-9 h-9 rounded-full bg-terracotta-tint text-terracotta-deep border border-terracotta/25 flex items-center justify-center font-label text-label-md shrink-0">
              {author?.display_name?.slice(0, 1).toUpperCase() || 'A'}
            </div>
          )}

          <div className="flex flex-col min-w-0">
            <span className="font-title text-title-sm text-on-surface truncate">
              {author?.display_name || 'Our Book'}
            </span>
            <span className="font-label text-label-sm text-on-surface-muted tabular-nums">
              {page.updated_at.slice(0, 10)}
            </span>
          </div>
        </div>

        <span className="inline-flex items-center gap-xs px-sm py-0.5 rounded-full bg-terracotta-tint text-terracotta-deep border border-terracotta/20 font-label text-label-sm shrink-0">
          <FileText className="w-3 h-3" strokeWidth={1.75} />
          <span>Our Notion</span>
        </span>
      </div>

      {/* Optional Cover Image */}
      {page.cover_url && (
        <img
          src={optimizeCloudinaryUrl(page.cover_url, 800)}
          alt={page.title}
          className="w-full h-36 object-cover border-y border-border"
        />
      )}

      {/* Note Body */}
      <Link
        to={`/notion/${page.id}`}
        className="mx-lg my-xs book-paper bg-book-page border border-border rounded-md p-lg flex flex-col gap-sm hover:border-terracotta/40 transition-colors duration-150"
      >
        <div className="flex items-center gap-xs">
          <span className="text-lg leading-none" aria-hidden="true">
            {page.icon || '📝'}
          </span>
          <h3 className="font-editorial text-headline-md text-on-surface truncate">
            {page.title}
          </h3>
        </div>

        {preview ? (
          <p className="font-body text-body-sm text-on-surface-muted whitespace-pre-line line-clamp-6">
            {preview}
          </p>
        ) : (
          <p className="font-script text-script-sm text-on-surface-muted">
            Empty note — tap to write together…
          </p>
        )}

        {page.tags.length > 0 && (
          <div className="flex flex-wrap gap-xs pt-xs">
            {page.tags.map((tag) => (
              <span
                key={tag}
                className="px-sm py-0.5 rounded-full bg-surface border border-border font-label text-label-sm text-on-surface-muted"
              >
                #{tag}
              </span>
            ))}
          </div>
        )}
      </Link>

      {/* Footer Link */}
      <div className="px-lg py-md flex items-center justify-between gap-sm">
        <span className="font-label text-label-sm text-on-surface-muted">
          {page.status_label || 'Shared Note'}
        </span>
        <Link
          to={`/notion/${page.id}`}
          className="inline-flex items-center gap-xs font-label text-label-sm text-terracotta-deep hover:underline"
        >
          <span>Open in Our Notion</span>
          <ArrowUpRight className="w-3.5 h-3.5" strokeWidth={1.75} />
        </Link>
      </div>
    </article>
  )
}

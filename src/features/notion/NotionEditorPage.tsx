import { useEffect, useRef, useState } from 'react'
import Image from '@tiptap/extension-image'
import { Table } from '@tiptap/extension-table'
import { TableCell } from '@tiptap/extension-table-cell'
import { TableHeader } from '@tiptap/extension-table-header'
import { TableRow } from '@tiptap/extension-table-row'
import TaskItem from '@tiptap/extension-task-item'
import TaskList from '@tiptap/extension-task-list'
import { EditorContent, useEditor } from '@tiptap/react'
import StarterKit from '@tiptap/starter-kit'
import { ArrowLeft, Calendar, MoreHorizontal, Pin, Tag } from 'lucide-react'
import { Link, useParams } from 'react-router'
import { AppShell } from '@/components/layout/AppShell'
import { useAuth } from '@/features/auth/useAuth'
import { useProfiles } from '@/features/days/useDays'
import { FormattingToolbar } from '@/features/notion/components/FormattingToolbar'
import { useNotionPage, useUpdateNotionPage } from '@/features/notion/useNotion'

export function NotionEditorPage() {
  const { id } = useParams<{ id: string }>()
  const { user } = useAuth()
  const { data: profiles = [] } = useProfiles()
  const { page, isLoading, presentUserIds } = useNotionPage(id, user?.id)
  const updatePage = useUpdateNotionPage()

  const [title, setTitle] = useState('')
  const [menuOpen, setMenuOpen] = useState(false)
  const saveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const initializedRef = useRef(false)

  const editor = useEditor({
    extensions: [
      StarterKit,
      Image,
      TaskList,
      TaskItem.configure({ nested: true }),
      Table.configure({ resizable: false }),
      TableRow,
      TableHeader,
      TableCell,
    ],
    content: { type: 'doc', content: [] },
    immediatelyRender: false,
    onUpdate: ({ editor: ed }) => {
      if (!id || !user) return
      if (saveTimerRef.current) clearTimeout(saveTimerRef.current)
      saveTimerRef.current = setTimeout(() => {
        updatePage.mutate({
          pageId: id,
          patch: {
            blocks: ed.getJSON() as Record<string, unknown>,
            last_edited_by: user.id,
          },
        })
      }, 800)
    },
  })

  useEffect(() => {
    if (!page || !editor) return
    if (!initializedRef.current) {
      setTitle(page.title)
      editor.commands.setContent(page.blocks)
      initializedRef.current = true
    } else if (page.last_edited_by !== user?.id) {
      setTitle(page.title)
      editor.commands.setContent(page.blocks)
    }
  }, [page, editor, user?.id])

  useEffect(() => {
    return () => {
      if (saveTimerRef.current) clearTimeout(saveTimerRef.current)
    }
  }, [])

  const handleTitleBlur = () => {
    if (!id || !user || !page || title.trim() === page.title) return
    updatePage.mutate({
      pageId: id,
      patch: { title: title.trim() || 'Untitled Page', last_edited_by: user.id },
    })
  }

  if (isLoading || !page) {
    return (
      <AppShell showBottomNav={false}>
        <header className="sticky top-0 z-30 bg-background/95 border-b border-border px-lg py-md flex items-center gap-sm">
          <Link
            to="/notion"
            aria-label="Back to Our Notion"
            className="inline-flex items-center justify-center w-8 h-8 rounded-full text-on-surface hover:bg-surface-subtle"
          >
            <ArrowLeft className="w-5 h-5" strokeWidth={1.75} />
          </Link>
          <span className="font-label text-label-md text-on-surface">Loading page…</span>
        </header>
      </AppShell>
    )
  }

  return (
    <AppShell showBottomNav={false}>
      {/* Minimal Top Bar */}
      <header className="sticky top-0 z-30 bg-background/95 border-b border-border px-lg py-md flex items-center justify-between gap-sm">
        <div className="flex items-center gap-sm min-w-0">
          <Link
            to="/notion"
            aria-label="Back to Our Notion"
            className="inline-flex items-center justify-center w-8 h-8 rounded-full text-on-surface hover:bg-surface-subtle shrink-0"
          >
            <ArrowLeft className="w-5 h-5" strokeWidth={1.75} />
          </Link>

          <nav aria-label="Breadcrumb" className="flex items-center gap-xs min-w-0">
            <span className="font-label text-label-md text-on-surface-muted truncate">
              Our Notion
            </span>
            <span className="text-on-surface-muted text-label-sm">/</span>
            <span className="font-label text-label-md text-on-surface truncate">{title}</span>
          </nav>
        </div>

        <div className="flex items-center gap-sm shrink-0 relative">
          {/* Live Presence Indicator */}
          <div className="flex items-center -space-x-2" role="status" aria-label="Live collaborators">
            {profiles.map((p) => {
              const online = presentUserIds.includes(p.id)
              return (
                <div
                  key={p.id}
                  className="relative w-7 h-7 rounded-full overflow-hidden ring-2 ring-background bg-surface-subtle flex items-center justify-center"
                >
                  {p.avatar_url ? (
                    <img src={p.avatar_url} alt={p.display_name} className="w-full h-full object-cover" />
                  ) : (
                    <span className="font-label text-[10px] text-terracotta-deep">
                      {p.display_name[0]}
                    </span>
                  )}
                  {online && (
                    <span
                      className="absolute bottom-0 right-0 w-2 h-2 rounded-full bg-success ring-1 ring-background"
                      aria-hidden="true"
                    />
                  )}
                </div>
              )
            })}
          </div>

          <button
            type="button"
            onClick={() => setMenuOpen((p) => !p)}
            aria-label="Page options"
            className="inline-flex items-center justify-center w-8 h-8 rounded-full text-on-surface hover:bg-surface-subtle cursor-pointer"
          >
            <MoreHorizontal className="w-5 h-5" strokeWidth={1.75} />
          </button>

          {menuOpen && (
            <div className="absolute right-0 top-10 z-40 bg-surface border border-border rounded-card p-xs shadow-md w-44">
              <button
                type="button"
                onClick={() => {
                  updatePage.mutate({
                    pageId: page.id,
                    patch: { is_pinned: !page.is_pinned },
                  })
                  setMenuOpen(false)
                }}
                className="w-full flex items-center gap-sm px-md py-sm rounded-sm hover:bg-surface-subtle font-label text-label-md text-on-surface cursor-pointer"
              >
                <Pin className="w-4 h-4 text-terracotta-deep" strokeWidth={1.75} />
                <span>{page.is_pinned ? 'Unpin Page' : 'Pin to Hub'}</span>
              </button>
            </div>
          )}
        </div>
      </header>

      {/* Optional Slim Cover Banner */}
      {page.cover_url && (
        <div className="w-full h-24 bg-surface-subtle overflow-hidden border-b border-border">
          <img src={page.cover_url} alt="" className="w-full h-full object-cover" />
        </div>
      )}

      {/* Block-Based Document Content */}
      <main className="flex-1 px-lg py-lg pb-28 flex flex-col gap-lg">
        <section className="flex flex-col gap-md">
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            onBlur={handleTitleBlur}
            className="w-full bg-transparent border-0 p-0 font-headline text-headline-lg text-on-surface focus:outline-none"
          />

          <div className="flex flex-wrap items-center gap-xs">
            <span className="inline-flex items-center gap-xs px-sm py-xs rounded-full bg-surface border border-border font-label text-label-sm text-on-surface-muted">
              <Tag className="w-3 h-3" strokeWidth={1.75} />
              Note
            </span>

            <span className="inline-flex items-center gap-xs px-sm py-xs rounded-full bg-terracotta-tint border border-terracotta/25 font-label text-label-sm text-terracotta-deep">
              <span className="w-1.5 h-1.5 rounded-full bg-terracotta" aria-hidden="true" />
              {page.status_label || 'In Progress'}
            </span>

            <span className="inline-flex items-center gap-xs px-sm py-xs rounded-full bg-surface border border-border font-label text-label-sm text-on-surface-muted tabular-nums">
              <Calendar className="w-3 h-3" strokeWidth={1.75} />
              {page.updated_at.slice(0, 10)}
            </span>
          </div>
        </section>

        <EditorContent editor={editor} />
      </main>

      <FormattingToolbar editor={editor} />
    </AppShell>
  )
}

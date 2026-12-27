import { useMemo, useState, type FormEvent } from 'react'
import {
  ArrowLeft,
  ChevronDown,
  ChevronRight,
  Compass,
  FileText,
  Folder,
  Plus,
  Search,
} from 'lucide-react'
import { Link, useNavigate } from 'react-router'
import { AppShell } from '@/components/layout/AppShell'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { useAuth } from '@/features/auth/useAuth'
import {
  useCreateNotionFolder,
  useCreateNotionPage,
  useNotionWorkspace,
} from '@/features/notion/useNotion'

export function NotionHubPage() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const { data, isLoading } = useNotionWorkspace()
  const createPage = useCreateNotionPage()
  const createFolder = useCreateNotionFolder()

  const [searchOpen, setSearchOpen] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const [expandedFolders, setExpandedFolders] = useState<Record<string, boolean>>({})
  const [showNewFolder, setShowNewFolder] = useState(false)
  const [folderName, setFolderName] = useState('')

  const folders = data?.folders ?? []
  const pages = data?.pages ?? []

  const filteredPages = useMemo(() => {
    if (!searchQuery.trim()) return pages
    const q = searchQuery.trim().toLowerCase()
    return pages.filter((p) => p.title.toLowerCase().includes(q))
  }, [pages, searchQuery])

  const pinnedPages = filteredPages.filter((p) => p.is_pinned).slice(0, 4)

  const handleNewPage = async (folderId: string | null = null) => {
    if (!user) return
    const page = await createPage.mutateAsync({ authorId: user.id, folderId })
    navigate(`/notion/${page.id}`)
  }

  const handleNewFolder = async (e: FormEvent) => {
    e.preventDefault()
    if (!folderName.trim()) return
    await createFolder.mutateAsync(folderName)
    setFolderName('')
    setShowNewFolder(false)
  }

  return (
    <AppShell showBottomNav={false}>
      <header className="sticky top-0 z-30 bg-background/95 border-b border-border px-lg py-md flex flex-col gap-sm">
        <div className="flex items-center justify-between gap-sm">
          <div className="flex items-center gap-sm min-w-0">
            <Link
              to="/space"
              aria-label="Back to Our Space"
              className="inline-flex items-center justify-center w-9 h-9 rounded-full text-on-surface hover:bg-surface-subtle shrink-0"
            >
              <ArrowLeft className="w-5 h-5" strokeWidth={1.75} />
            </Link>
            <h1 className="font-headline text-headline-md text-on-surface truncate">Our Notion</h1>
          </div>

          <div className="flex items-center gap-sm shrink-0">
            <button
              type="button"
              onClick={() => setSearchOpen((p) => !p)}
              aria-label="Search workspace pages"
              className="inline-flex items-center justify-center w-9 h-9 rounded-full text-on-surface hover:bg-surface-subtle cursor-pointer"
            >
              <Search className="w-5 h-5" strokeWidth={1.75} />
            </button>

            <button
              type="button"
              disabled={createPage.isPending}
              onClick={() => void handleNewPage(null)}
              className="inline-flex items-center gap-xs px-md py-sm rounded-full bg-terracotta-deep text-on-terracotta-deep font-label text-label-md whitespace-nowrap hover:bg-terracotta cursor-pointer"
            >
              <Plus className="w-4 h-4" strokeWidth={2} />
              <span>New Page</span>
            </button>
          </div>
        </div>

        {searchOpen && (
          <div className="flex items-center gap-sm bg-surface border border-border rounded-full px-md py-xs">
            <Search className="w-4 h-4 text-on-surface-muted shrink-0" strokeWidth={1.75} />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search pages…"
              className="w-full bg-transparent border-0 p-0 text-body-sm text-on-surface placeholder:text-on-surface-muted focus:outline-none"
            />
          </div>
        )}
      </header>

      <main className="flex-1 px-lg py-lg pb-16 flex flex-col gap-2xl">
        {/* Quick Pinned */}
        <section aria-label="Quick Pinned Pages" className="flex flex-col gap-md">
          <div className="flex items-center justify-between">
            <h2 className="font-title text-title-sm text-on-surface">Quick Pinned</h2>
            <span className="font-label text-label-sm text-on-surface-muted tabular-nums">
              {pinnedPages.length} pages
            </span>
          </div>

          {pinnedPages.length === 0 ? (
            <div className="bg-surface border border-border rounded-card p-lg text-center">
              <p className="font-body text-body-sm text-on-surface-muted">
                Pin your favorite study plans, coffee lists, or trip notes for quick access here.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-sm items-stretch">
              {pinnedPages.map((page, idx) => (
                <Link
                  key={page.id}
                  to={`/notion/${page.id}`}
                  className="bg-surface border border-border rounded-card p-md flex flex-col justify-between gap-md h-full hover:bg-terracotta-tint/40 transition-colors duration-150"
                >
                  <span
                    className={`w-8 h-8 rounded-sm flex items-center justify-center shrink-0 ${
                      idx % 2 === 0
                        ? 'bg-terracotta-tint text-terracotta-deep'
                        : 'bg-background border border-border text-on-surface'
                    }`}
                  >
                    <Compass className="w-4 h-4" strokeWidth={1.75} />
                  </span>
                  <div className="flex flex-col gap-xs">
                    <h3 className="font-title text-title-sm text-on-surface text-balance line-clamp-2">
                      {page.title}
                    </h3>
                    <span className="font-label text-label-sm text-on-surface-muted tabular-nums">
                      Updated {page.updated_at.slice(0, 10)}
                    </span>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </section>

        {/* Folders & Databases */}
        <section aria-label="Folders and Databases" className="flex flex-col gap-md">
          <div className="flex items-center justify-between">
            <h2 className="font-title text-title-sm text-on-surface">Folders &amp; Databases</h2>
            <button
              type="button"
              onClick={() => setShowNewFolder((p) => !p)}
              className="font-label text-label-sm text-terracotta-deep hover:underline cursor-pointer"
            >
              + New Folder
            </button>
          </div>

          {showNewFolder && (
            <form
              onSubmit={handleNewFolder}
              className="bg-surface border border-border rounded-card p-md flex items-center gap-sm"
            >
              <Input
                placeholder="Folder name (e.g. University)"
                value={folderName}
                onChange={(e) => setFolderName(e.target.value)}
                required
              />
              <Button type="submit" size="sm" disabled={createFolder.isPending}>
                Add
              </Button>
            </form>
          )}

          {isLoading ? (
            <p className="font-body text-body-sm text-on-surface-muted text-center py-lg">
              Loading workspace…
            </p>
          ) : (
            <div className="bg-surface border border-border rounded-card divide-y divide-border overflow-hidden">
              {folders.map((folder) => {
                const folderPages = filteredPages.filter((p) => p.folder_id === folder.id)
                const isOpen = expandedFolders[folder.id] ?? true
                return (
                  <div key={folder.id} className="flex flex-col">
                    <button
                      type="button"
                      aria-expanded={isOpen}
                      onClick={() =>
                        setExpandedFolders((prev) => ({ ...prev, [folder.id]: !isOpen }))
                      }
                      className="w-full px-lg py-md flex items-center justify-between gap-md hover:bg-surface-subtle/50 cursor-pointer"
                    >
                      <div className="flex items-center gap-md min-w-0">
                        <span className="w-1 h-5 rounded-full bg-terracotta shrink-0" aria-hidden="true" />
                        <Folder className="w-4 h-4 text-terracotta-deep shrink-0" strokeWidth={1.75} />
                        <span className="font-title text-title-sm text-on-surface truncate">
                          {folder.name}
                        </span>
                      </div>
                      <div className="flex items-center gap-sm shrink-0">
                        <span className="font-label text-label-sm text-on-surface-muted tabular-nums">
                          {folderPages.length} pages
                        </span>
                        {isOpen ? (
                          <ChevronDown className="w-4 h-4 text-on-surface-muted" strokeWidth={1.75} />
                        ) : (
                          <ChevronRight className="w-4 h-4 text-on-surface-muted" strokeWidth={1.75} />
                        )}
                      </div>
                    </button>

                    {isOpen && (
                      <div className="bg-background/60 border-t border-border divide-y divide-border">
                        {folderPages.map((page) => (
                          <Link
                            key={page.id}
                            to={`/notion/${page.id}`}
                            className="px-lg py-sm pl-3xl flex items-center justify-between gap-sm hover:bg-surface-subtle/60"
                          >
                            <div className="flex items-center gap-sm min-w-0">
                              <FileText className="w-3.5 h-3.5 text-on-surface-muted shrink-0" strokeWidth={1.75} />
                              <span className="font-body text-body-sm text-on-surface truncate">
                                {page.title}
                              </span>
                            </div>
                            <span className="font-label text-label-sm text-on-surface-muted tabular-nums">
                              {page.updated_at.slice(0, 10)}
                            </span>
                          </Link>
                        ))}
                        <button
                          type="button"
                          onClick={() => void handleNewPage(folder.id)}
                          className="w-full px-lg py-sm pl-3xl text-left font-label text-label-sm text-terracotta-deep hover:bg-terracotta-tint/40 cursor-pointer"
                        >
                          + Add page in {folder.name}
                        </button>
                      </div>
                    )}
                  </div>
                )
              })}

              {/* Unfiled Pages */}
              {filteredPages
                .filter((p) => !p.folder_id)
                .map((page) => (
                  <Link
                    key={page.id}
                    to={`/notion/${page.id}`}
                    className="px-lg py-md flex items-center justify-between gap-sm hover:bg-surface-subtle/50"
                  >
                    <div className="flex items-center gap-md min-w-0">
                      <span className="w-1 h-5 rounded-full bg-border shrink-0" aria-hidden="true" />
                      <FileText className="w-4 h-4 text-on-surface-muted shrink-0" strokeWidth={1.75} />
                      <span className="font-title text-title-sm text-on-surface truncate">
                        {page.title}
                      </span>
                    </div>
                    <span className="font-label text-label-sm text-on-surface-muted tabular-nums">
                      {page.updated_at.slice(0, 10)}
                    </span>
                  </Link>
                ))}
            </div>
          )}
        </section>
      </main>
    </AppShell>
  )
}

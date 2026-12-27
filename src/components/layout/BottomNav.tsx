import { BookOpen, LayoutGrid, MapPin, Plus, Users } from 'lucide-react'
import { NavLink } from 'react-router'
import { cn } from '@/lib/utils'
import { useUiStore } from '@/stores/useUiStore'

interface BottomNavProps {
  variant?: 'light' | 'dark'
}

export function BottomNav({ variant = 'light' }: BottomNavProps) {
  const openComposer = useUiStore((s) => s.openComposer)
  const isDark = variant === 'dark'

  const navLinkClass = ({ isActive }: { isActive: boolean }) =>
    cn(
      'flex flex-col items-center justify-center gap-0.5 py-xs rounded-md transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-terracotta',
      isDark
        ? isActive
          ? 'text-terracotta'
          : 'text-surface/70 hover:text-surface'
        : isActive
          ? 'text-terracotta-deep'
          : 'text-on-surface hover:text-terracotta-deep',
    )

  return (
    <nav
      aria-label="Primary navigation"
      style={{ paddingBottom: 'calc(0.5rem + var(--safe-bottom))' }}
      className={cn(
        'fixed bottom-0 inset-x-0 z-30 max-w-[390px] mx-auto px-md pt-sm border-t',
        isDark
          ? 'bg-on-surface border-surface/15'
          : 'bg-surface/95 border-border backdrop-blur-xs',
      )}
    >
      <div className="grid grid-cols-5 items-center">
        <NavLink to="/" end className={navLinkClass}>
          {({ isActive }) => (
            <>
              <BookOpen className="w-5 h-5" strokeWidth={isActive ? 2 : 1.75} />
              <span className={cn('font-label text-label-sm', isDark && isActive && 'text-surface')}>
                Book
              </span>
              {isActive && <span className="w-1 h-1 rounded-full bg-terracotta" aria-hidden="true" />}
            </>
          )}
        </NavLink>

        <NavLink to="/feed" className={navLinkClass}>
          {({ isActive }) => (
            <>
              <LayoutGrid className="w-5 h-5" strokeWidth={isActive ? 2 : 1.75} />
              <span className={cn('font-label text-label-sm', isDark && isActive && 'text-surface')}>
                Feed
              </span>
              {isActive && <span className="w-1 h-1 rounded-full bg-terracotta" aria-hidden="true" />}
            </>
          )}
        </NavLink>

        <div className="flex items-center justify-center">
          <button
            type="button"
            onClick={() => openComposer('Post')}
            aria-label="Create new memory"
            className="w-12 h-12 rounded-full bg-terracotta-deep text-on-terracotta-deep flex items-center justify-center shadow-sm transition-transform duration-150 hover:scale-105 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-terracotta focus-visible:ring-offset-2 cursor-pointer"
          >
            <Plus className="w-6 h-6" strokeWidth={2.25} />
          </button>
        </div>

        <NavLink to="/map" className={navLinkClass}>
          {({ isActive }) => (
            <>
              <MapPin className="w-5 h-5" strokeWidth={isActive ? 2 : 1.75} />
              <span className={cn('font-label text-label-sm', isDark && isActive && 'text-surface')}>
                Map
              </span>
              {isActive && <span className="w-1 h-1 rounded-full bg-terracotta" aria-hidden="true" />}
            </>
          )}
        </NavLink>

        <NavLink to="/space" className={navLinkClass}>
          {({ isActive }) => (
            <>
              <Users className="w-5 h-5" strokeWidth={isActive ? 2 : 1.75} />
              <span className={cn('font-label text-label-sm', isDark && isActive && 'text-surface')}>
                Space
              </span>
              {isActive && <span className="w-1 h-1 rounded-full bg-terracotta" aria-hidden="true" />}
            </>
          )}
        </NavLink>
      </div>
    </nav>
  )
}

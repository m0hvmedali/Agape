import type { ReactNode } from 'react'
import { BottomNav } from '@/components/layout/BottomNav'
import { cn } from '@/lib/utils'

interface AppShellProps {
  children: ReactNode
  showBottomNav?: boolean
  navVariant?: 'light' | 'dark'
  className?: string
}

export function AppShell({
  children,
  showBottomNav = true,
  navVariant = 'light',
  className,
}: AppShellProps) {
  return (
    <div
      style={{ paddingTop: 'var(--safe-top)' }}
      className={cn(
        'min-h-dvh max-w-[448px] mx-auto bg-background flex flex-col relative',
        className,
      )}
    >
      <div
        aria-hidden="true"
        style={{ height: 'var(--safe-top)' }}
        className={cn(
          'fixed top-0 inset-x-0 z-40 max-w-[448px] mx-auto pointer-events-none',
          navVariant === 'dark' ? 'bg-on-surface' : 'bg-background/95',
        )}
      />
      {children}
      {showBottomNav && <BottomNav variant={navVariant} />}
    </div>
  )
}

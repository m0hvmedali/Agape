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
      className={cn(
        'min-h-dvh max-w-[390px] mx-auto bg-background flex flex-col relative',
        className,
      )}
    >
      {children}
      {showBottomNav && <BottomNav variant={navVariant} />}
    </div>
  )
}

import type { ReactNode } from 'react'
import { Navigate, useLocation } from 'react-router'
import { useAuth } from '@/features/auth/useAuth'

export function AuthGuard({ children }: { children: ReactNode }) {
  const { session, loading } = useAuth()
  const location = useLocation()

  if (loading) {
    return (
      <div className="min-h-dvh max-w-[448px] mx-auto bg-background flex flex-col items-center justify-center gap-sm px-lg">
        <div className="flex items-baseline gap-0.5">
          <span className="font-headline text-headline-lg text-on-surface tracking-tight">agape</span>
          <span className="w-2 h-2 rounded-full bg-terracotta inline-block" />
        </div>
        <p className="font-label text-label-sm text-on-surface-muted">Opening our book…</p>
      </div>
    )
  }

  if (!session) {
    return <Navigate to="/login" state={{ from: location }} replace />
  }

  return <>{children}</>
}

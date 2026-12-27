import { useState, type FormEvent } from 'react'
import { Navigate } from 'react-router'
import { Lock } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { useAuth } from '@/features/auth/useAuth'
import { isSupabaseConfigured, supabase } from '@/lib/supabase'

export function LoginPage() {
  const { session } = useAuth()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  if (session) {
    return <Navigate to="/" replace />
  }

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setError(null)

    if (!isSupabaseConfigured) {
      setError('Supabase credentials are not configured yet in app/.env.local.')
      return
    }

    setSubmitting(true)
    const { error: signInError } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    })
    setSubmitting(false)

    if (signInError) {
      setError(signInError.message)
    }
  }

  return (
    <div className="min-h-dvh max-w-[390px] mx-auto bg-background px-lg py-3xl flex flex-col justify-center">
      <div className="book-paper bg-book-page border border-border rounded-card p-2xl flex flex-col gap-xl">
        <header className="flex flex-col items-center text-center gap-xs">
          <div className="w-10 h-10 rounded-full bg-terracotta-tint border border-terracotta/25 text-terracotta-deep flex items-center justify-center mb-xs">
            <Lock className="w-4 h-4" strokeWidth={1.75} />
          </div>
          <div className="flex items-baseline gap-0.5">
            <h1 className="font-headline text-headline-lg text-on-surface tracking-tight">agape</h1>
            <span className="w-2 h-2 rounded-full bg-terracotta inline-block" aria-hidden="true" />
          </div>
          <p className="font-script text-script-md text-on-surface-muted">
            Our private memory box
          </p>
        </header>

        {!isSupabaseConfigured && (
          <div className="bg-terracotta-tint border border-terracotta/25 rounded-md px-md py-sm">
            <p className="font-body text-body-sm text-terracotta-deep">
              Connect Supabase by adding <code className="font-mono text-xs">VITE_SUPABASE_URL</code> and{' '}
              <code className="font-mono text-xs">VITE_SUPABASE_ANON_KEY</code> to{' '}
              <code className="font-mono text-xs">app/.env.local</code>.
            </p>
          </div>
        )}

        <form onSubmit={handleSubmit} className="flex flex-col gap-md">
          <div className="flex flex-col gap-xs">
            <label htmlFor="agape-email" className="font-label text-label-md text-on-surface">
              Email
            </label>
            <Input
              id="agape-email"
              type="email"
              autoComplete="email"
              required
              placeholder="you@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>

          <div className="flex flex-col gap-xs">
            <label htmlFor="agape-password" className="font-label text-label-md text-on-surface">
              Password
            </label>
            <Input
              id="agape-password"
              type="password"
              autoComplete="current-password"
              required
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>

          {error && (
            <p role="alert" className="font-body text-body-sm text-error">
              {error}
            </p>
          )}

          <Button type="submit" disabled={submitting} className="w-full mt-xs">
            {submitting ? 'Opening…' : 'Open Our Book'}
          </Button>
        </form>

        <p className="font-label text-label-sm text-on-surface-muted text-center">
          Private two-person sanctuary · Invite only
        </p>
      </div>
    </div>
  )
}

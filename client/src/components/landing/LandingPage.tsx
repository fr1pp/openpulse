import { Link } from '@tanstack/react-router'
import { Button } from '@/components/ui/button'
import type { AuthState } from '@/hooks/use-auth'

export function LandingPage({ auth }: { auth: AuthState }) {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-background px-4">
      {/* Wordmark */}
      <div className="mb-4 flex items-center text-3xl font-semibold tracking-tight">
        <span className="text-foreground">open</span>
        <span className="text-red-500">pulse</span>
      </div>

      <p className="mb-8 text-center text-muted-foreground">
        Real-time vitals monitoring
      </p>

      {/* Auth-aware CTAs */}
      <div className="flex flex-col gap-3 sm:flex-row">
        {auth.isAuthenticated ? (
          auth.user?.role === 'patient' ? (
            <Button asChild size="lg">
              <Link to="/portal/vitals">Go to Portal</Link>
            </Button>
          ) : (
            <Button asChild size="lg">
              <Link to="/dashboard">Go to Dashboard</Link>
            </Button>
          )
        ) : (
          <>
            <Button asChild size="lg">
              <Link to="/login">Sign In</Link>
            </Button>
            <Button asChild variant="outline" size="lg">
              <Link to="/patient-login">Patient Access</Link>
            </Button>
          </>
        )}
      </div>
    </div>
  )
}

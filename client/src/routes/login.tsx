import { createFileRoute, redirect, Link, useNavigate } from '@tanstack/react-router'
import { z } from 'zod/v4'
import { Card, CardContent, CardHeader } from '@/components/ui/card'
import { LoginForm } from '@/components/auth/LoginForm'
import { useLogin } from '@/api/mutations/auth'

const loginSearchSchema = z.object({
  redirect: z.string().optional().default('/dashboard'),
})

export const Route = createFileRoute('/login')({
  validateSearch: loginSearchSchema,
  beforeLoad: ({ context, search }) => {
    if (context.auth.isAuthenticated && context.auth.user?.role === 'clinician') {
      throw redirect({ to: search.redirect || '/dashboard' })
    }
  },
  component: LoginPage,
})

function LoginPage() {
  const { redirect: redirectTo } = Route.useSearch()
  const navigate = useNavigate()
  const login = useLogin()

  const handleSubmit = (email: string, password: string) => {
    login.mutate(
      { email, password },
      {
        onSuccess: () => {
          navigate({ to: redirectTo || '/dashboard' })
        },
      },
    )
  }

  const errorMessage = login.error
    ? login.error.message.toLowerCase().includes('invalid') ||
      login.error.message.toLowerCase().includes('incorrect')
      ? 'Incorrect email or password. Please try again.'
      : 'Something went wrong. Please try again.'
    : null

  return (
    <main className="flex min-h-screen items-center justify-center bg-background px-4">
      {/* Subtle radial vignette to give the flat background depth */}
      <div
        className="pointer-events-none fixed inset-0"
        aria-hidden="true"
        style={{
          background:
            'radial-gradient(ellipse 80% 60% at 50% 40%, transparent 40%, oklch(0.94 0.012 78 / 0.45) 100%)',
        }}
      />

      <div className="relative w-full max-w-sm">
        <Link
          to="/"
          aria-label="openpulse — go to home"
          className="mb-8 flex items-center justify-center gap-0 font-display text-2xl font-semibold tracking-tight transition-opacity hover:opacity-75 focus-visible:rounded-sm focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring"
        >
          <span className="text-foreground">open</span>
          <span className="text-destructive">pulse</span>
        </Link>

        <Card className="shadow-sm ring-1 ring-border/60">
          <CardHeader className="pb-4 pt-8 text-center">
            <h1 className="font-display text-xl font-semibold tracking-tight text-foreground">
              Sign in
            </h1>
            <p className="mt-1 text-sm text-muted-foreground">
              Clinician access
            </p>
          </CardHeader>
          <CardContent className="pb-8">
            <LoginForm
              onSubmit={handleSubmit}
              isPending={login.isPending}
              error={errorMessage}
            />

            <div className="mt-6 text-center text-sm text-muted-foreground">
              Are you a patient?{' '}
              <Link
                to="/patient-login"
                className="font-medium text-primary underline-offset-4 hover:underline focus-visible:rounded-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
              >
                Log in here
              </Link>
            </div>
          </CardContent>
        </Card>
      </div>
    </main>
  )
}

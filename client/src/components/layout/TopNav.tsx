import { useState } from 'react'
import { Link, useRouterState, useNavigate } from '@tanstack/react-router'
import type { LucideIcon } from 'lucide-react'
import { Activity, LayoutDashboard, Loader2, LogOut, Menu, User, Users } from 'lucide-react'
import { cn } from '@/lib/utils'
import { useScrollDirection } from '@/hooks/use-scroll-direction'
import { useAuth } from '@/hooks/use-auth'
import { useLogout } from '@/api/mutations/auth'
import { Logo } from './Logo'
import { ThemeToggle } from './ThemeToggle'
import { UserMenu } from './UserMenu'
import { ConnectionIndicator } from '@/components/connection/ConnectionIndicator'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { Button } from '@/components/ui/button'
import { Separator } from '@/components/ui/separator'
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet'

const navLinks: { label: string; to: string; matchPrefix: string; icon: LucideIcon }[] = [
  { label: 'Dashboard', to: '/dashboard', matchPrefix: '/dashboard', icon: LayoutDashboard },
  { label: 'Patients',  to: '/management', matchPrefix: '/management', icon: Users },
  { label: 'Simulator', to: '/simulator',  matchPrefix: '/simulator',  icon: Activity },
]

interface TopNavProps {
  /** Hide the clinician nav links (Dashboard, Patients, Simulator),
   *  ConnectionIndicator, and mobile hamburger. Use for portal and public pages. */
  showNavLinks?: boolean
  /** Replace the entire right-side icon cluster. When provided, ThemeToggle and
   *  UserMenu are also suppressed — the caller owns the right side completely. */
  rightContent?: React.ReactNode
}

export function TopNav({ showNavLinks = true, rightContent }: TopNavProps) {
  const direction = useScrollDirection()
  const pathname = useRouterState({ select: (s) => s.location.pathname })
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)

  const { user } = useAuth()
  const logout = useLogout()
  const navigate = useNavigate()

  const initials = (user?.firstName?.charAt(0) ?? '') + (user?.lastName?.charAt(0) ?? '')
  const fullName = user ? `${user.firstName} ${user.lastName}` : 'User'
  const email = user?.email ?? ''

  function handleLogout() {
    logout.mutate(undefined, {
      onSuccess: () => {
        navigate({ to: '/' })
        setMobileMenuOpen(false)
      },
    })
  }

  return (
    <>
      <header
        className={cn(
          'fixed top-0 inset-x-0 z-40 border-b border-border bg-background/95 supports-[backdrop-filter]:bg-background/90 backdrop-blur-sm transition-transform duration-300 ease-in-out',
          direction === 'down' ? '-translate-y-full md:translate-y-0' : 'translate-y-0'
        )}
      >
        <div className="flex items-center justify-between h-14 px-4 md:px-6 mx-auto max-w-7xl">
          {/* Left: hamburger (mobile) + logo + connection status */}
          <div className="flex items-baseline gap-2">
            {showNavLinks && (
              <Button
                variant="ghost"
                size="icon"
                onClick={() => setMobileMenuOpen(true)}
                className="md:hidden h-8 w-8 -ml-1 text-muted-foreground hover:text-foreground shrink-0 self-center"
                aria-label="Open navigation menu"
                aria-expanded={mobileMenuOpen}
                aria-controls="mobile-nav-sheet"
              >
                <Menu className="h-5 w-5" />
              </Button>
            )}
            <Logo />
            {showNavLinks && <ConnectionIndicator />}
          </div>

          {/* Center: nav links — desktop only */}
          {showNavLinks && (
            <nav className="hidden md:flex items-center gap-1 absolute left-1/2 -translate-x-1/2">
              {navLinks.map((link) => {
                const isActive = pathname.startsWith(link.matchPrefix)
                return (
                  <Link
                    key={link.to}
                    to={link.to}
                    aria-current={isActive ? 'page' : undefined}
                    className={cn(
                      'relative px-3 py-1.5 rounded-md text-sm transition-colors duration-150',
                      isActive
                        ? 'text-foreground font-medium after:absolute after:inset-x-3 after:bottom-0 after:h-px after:rounded-full after:bg-foreground/40'
                        : 'text-muted-foreground hover:text-foreground hover:bg-muted/40'
                    )}
                  >
                    {link.label}
                  </Link>
                )
              })}
            </nav>
          )}

          {/* Right: indicators + theme + user */}
          <div className="flex items-center gap-1">
            {rightContent ?? (
              <>
                <ThemeToggle />
                <UserMenu />
              </>
            )}
          </div>
        </div>
      </header>

      {showNavLinks && (
        <Sheet open={mobileMenuOpen} onOpenChange={setMobileMenuOpen}>
          <SheetContent
            id="mobile-nav-sheet"
            side="left"
            className="w-72 p-0 flex flex-col"
          >
            {/* Sidebar header */}
            <SheetHeader className="px-5 py-4 border-b border-border shrink-0">
              <SheetTitle className="sr-only">Navigation menu</SheetTitle>
              <Logo />
            </SheetHeader>

            {/* Nav links */}
            <nav className="flex flex-col gap-0.5 p-3 flex-1 overflow-y-auto">
              {navLinks.map((link) => {
                const Icon = link.icon
                const isActive = pathname.startsWith(link.matchPrefix)
                return (
                  <SheetClose asChild key={link.to}>
                    <Link
                      to={link.to}
                      aria-current={isActive ? 'page' : undefined}
                      className={cn(
                        'flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors duration-150',
                        isActive
                          ? 'text-foreground bg-muted/70'
                          : 'text-muted-foreground hover:text-foreground hover:bg-muted/40'
                      )}
                    >
                      <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                      {link.label}
                    </Link>
                  </SheetClose>
                )
              })}
            </nav>

            {/* User section */}
            <div className="border-t border-border p-4 space-y-3 shrink-0">
              <Separator className="sr-only" />
              <div className="flex items-center gap-3 px-1">
                <Avatar className="h-8 w-8 shrink-0">
                  <AvatarFallback className="bg-amber-100 text-amber-900 dark:bg-amber-900/30 dark:text-amber-100 text-xs font-semibold">
                    {initials || <User className="h-3.5 w-3.5" />}
                  </AvatarFallback>
                </Avatar>
                <div className="flex flex-col gap-0.5 min-w-0">
                  <span className="text-sm font-medium leading-snug truncate">{fullName}</span>
                  {email && <span className="text-xs text-muted-foreground truncate">{email}</span>}
                </div>
              </div>
              <Button
                variant="ghost"
                size="sm"
                className="w-full justify-start text-muted-foreground hover:text-foreground gap-2 -ml-1"
                onClick={handleLogout}
                disabled={logout.isPending}
              >
                {logout.isPending
                  ? <Loader2 className="h-4 w-4 animate-spin" />
                  : <LogOut className="h-4 w-4" />}
                {logout.isPending ? 'Signing out…' : 'Log out'}
              </Button>
            </div>
          </SheetContent>
        </Sheet>
      )}
    </>
  )
}

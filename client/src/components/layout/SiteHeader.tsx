import { useRouterState } from '@tanstack/react-router'
import { Separator } from '@/components/ui/separator'
import { SidebarTrigger } from '@/components/ui/sidebar'
import { ThemeToggle } from './ThemeToggle'
import { ConnectionIndicator } from '@/components/connection/ConnectionIndicator'

const pathToTitle: Record<string, string> = {
  '/dashboard': 'Dashboard',
  '/management': 'Patients',
  '/simulator': 'Simulator',
}

function usePageTitle(): string {
  const pathname = useRouterState({ select: (s) => s.location.pathname })
  for (const [prefix, title] of Object.entries(pathToTitle)) {
    if (pathname.startsWith(prefix)) return title
  }
  return 'OpenPulse'
}

export function SiteHeader() {
  const title = usePageTitle()

  return (
    <header className="flex h-12 shrink-0 items-center gap-2 border-b border-border/60 px-4">
      <SidebarTrigger className="-ml-1" />
      <Separator orientation="vertical" className="h-4" />
      <span className="text-sm font-medium text-foreground/80">{title}</span>
      <div className="ml-auto flex items-center gap-1">
        <ConnectionIndicator />
        <ThemeToggle />
      </div>
    </header>
  )
}

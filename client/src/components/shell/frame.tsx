import type { AuthUser, ClinicianUser } from "@openpulse/shared";
import { Link } from "@tanstack/react-router";
import { Button } from "@ui-sdk/react/button";
import { Activity, LayoutGrid, Users } from "lucide-react";
import type { ReactNode } from "react";

import { Logo } from "./brand.tsx";
import { ConnectionBadge } from "./connection-badge.tsx";
import { ThemeMenu, UserMenu } from "./menus.tsx";

const NAV = [
  { to: "/dashboard", label: "Ward", icon: LayoutGrid },
  { to: "/patients", label: "Patients", icon: Users },
  { to: "/simulator", label: "Simulator", icon: Activity },
] as const;

function SkipLink() {
  return (
    <a
      href="#main"
      className="sr-only rounded-(--radius-control) bg-surface px-4 py-2 font-semibold focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50"
    >
      Skip to content
    </a>
  );
}

// The same bar tops every page: the logo, where you can go, and who you are.
function TopBar({ nav, children }: { nav?: ReactNode; children?: ReactNode }) {
  return (
    <header className="sticky top-0 z-30 border-b border-line bg-surface">
      <div className="mx-auto flex h-bar max-w-page items-center gap-6 px-gutter">
        <Logo />
        {nav}
        <div className="ms-auto flex items-center gap-1">{children}</div>
      </div>
    </header>
  );
}

function TopNav() {
  return (
    <nav aria-label="Main" className="hidden items-center gap-1 md:flex">
      {NAV.map((item) => (
        <Button
          key={item.to}
          data-variant="ghost"
          render={<Link to={item.to} />}
          className="gap-2 text-ink-2 aria-[current=page]:bg-sunken aria-[current=page]:font-bold aria-[current=page]:text-ink"
        >
          <item.icon />
          {item.label}
        </Button>
      ))}
    </nav>
  );
}

function TabBar() {
  return (
    <nav
      aria-label="Main"
      className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-3 border-t border-line bg-surface pb-[env(safe-area-inset-bottom)] md:hidden"
    >
      {NAV.map((item) => (
        <Button
          key={item.to}
          data-variant="ghost"
          render={<Link to={item.to} />}
          className="h-14 flex-col gap-0.5 rounded-none text-xs aria-[current=page]:font-bold aria-[current=page]:text-accent"
        >
          <item.icon />
          {item.label}
        </Button>
      ))}
    </nav>
  );
}

function Session({ user }: { user: AuthUser }) {
  return (
    <>
      <ConnectionBadge />
      <ThemeMenu />
      <UserMenu user={user} />
    </>
  );
}

export function ClinicianFrame({ user, children }: { user: ClinicianUser; children: ReactNode }) {
  return (
    <div className="min-h-dvh pb-14 md:pb-0">
      <SkipLink />
      <TopBar nav={<TopNav />}>
        <Session user={user} />
      </TopBar>
      {children}
      <TabBar />
    </div>
  );
}

export function PatientFrame({ user, children }: { user: AuthUser; children: ReactNode }) {
  return (
    <div className="min-h-dvh">
      <SkipLink />
      <TopBar>
        <Session user={user} />
      </TopBar>
      {children}
    </div>
  );
}

// For pages anyone can open. `actions` sit beside the theme menu.
export function PublicFrame({ actions, children }: { actions?: ReactNode; children: ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col">
      <SkipLink />
      <TopBar>
        <ThemeMenu />
        {actions}
      </TopBar>
      {children}
    </div>
  );
}

import type { ClinicianUser } from "@openpulse/shared";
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

export function AppShell({ user, children }: { user: ClinicianUser; children: ReactNode }) {
  return (
    <div className="min-h-dvh lg:grid lg:grid-cols-[15rem_1fr]">
      <SkipLink />

      <aside className="hidden border-r border-line bg-surface lg:block">
        <div className="sticky top-0 flex h-dvh flex-col px-3 py-4">
          <Logo className="px-2" />
          <nav aria-label="Main" className="mt-8 flex flex-col gap-1">
            {NAV.map((item) => (
              <Button
                key={item.to}
                data-variant="ghost"
                render={<Link to={item.to} />}
                className="h-10! justify-start! gap-3! no-underline aria-[current=page]:bg-sunken aria-[current=page]:font-bold"
              >
                <item.icon aria-hidden="true" />
                {item.label}
              </Button>
            ))}
          </nav>
          <div className="mt-auto flex items-center justify-between gap-2 border-t border-line px-2 pt-3">
            <ConnectionBadge />
            <div className="flex items-center gap-1">
              <ThemeMenu />
              <UserMenu user={user} />
            </div>
          </div>
        </div>
      </aside>

      <header className="sticky top-0 z-30 flex h-14 items-center justify-between gap-3 border-b border-line bg-surface px-4 lg:hidden">
        <Logo />
        <div className="flex items-center gap-1">
          <ConnectionBadge className="mr-2" />
          <ThemeMenu />
          <UserMenu user={user} />
        </div>
      </header>

      <main id="main" className="min-w-0 px-4 pt-6 pb-24 sm:px-6 lg:px-8 lg:pt-8 lg:pb-12 xl:px-10">
        <div className="mx-auto max-w-6xl">{children}</div>
      </main>

      <nav
        aria-label="Main"
        className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-3 border-t border-line bg-surface pb-[env(safe-area-inset-bottom)] lg:hidden"
      >
        {NAV.map((item) => (
          <Button
            key={item.to}
            data-variant="ghost"
            render={<Link to={item.to} />}
            className="h-14! flex-col! gap-0.5! rounded-none! text-xs! no-underline aria-[current=page]:font-bold aria-[current=page]:text-accent"
          >
            <item.icon aria-hidden="true" />
            {item.label}
          </Button>
        ))}
      </nav>
    </div>
  );
}

export function PublicHeader({ children }: { children?: ReactNode }) {
  return (
    <header className="border-b border-line bg-surface">
      <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-3 px-4 sm:px-6">
        <Logo />
        <div className="flex items-center gap-1">{children}</div>
      </div>
    </header>
  );
}

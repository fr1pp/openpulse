import type { ReactNode } from "react";

import { cx } from "@/lib/format.ts";

import { Skeleton } from "./feedback.tsx";

const WIDTH = {
  wide: "max-w-page",
  form: "max-w-form",
} as const;

export function Page({
  width = "wide",
  children,
}: {
  width?: keyof typeof WIDTH;
  children: ReactNode;
}) {
  return (
    <main id="main" className={cx("mx-auto w-full px-gutter pt-5 pb-10 lg:pt-6", WIDTH[width])}>
      {children}
    </main>
  );
}

interface PageHeaderProps {
  title: ReactNode;
  eyebrow?: ReactNode;
  badge?: ReactNode;
  description?: ReactNode;
  actions?: ReactNode;
}

export function PageHeader({ title, eyebrow, badge, description, actions }: PageHeaderProps) {
  return (
    <header className="mb-5 flex flex-wrap items-center justify-between gap-x-8 gap-y-3">
      <div className="min-w-0">
        {eyebrow && <div className="mb-1 eyebrow">{eyebrow}</div>}
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <h1 className="text-3xl font-extrabold tracking-tight">{title}</h1>
          {badge}
        </div>
        {description && <div className="mt-1 max-w-prose text-ink-2">{description}</div>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </header>
  );
}

// Holds a header's place while its content loads, without announcing an empty heading.
export function PageHeaderSkeleton({ eyebrow }: { eyebrow?: ReactNode }) {
  return (
    <div className="mb-5">
      {eyebrow && <div className="mb-1 eyebrow">{eyebrow}</div>}
      <Skeleton className="h-8 w-56" />
      <Skeleton className="mt-2 h-5 w-80 max-w-full" />
    </div>
  );
}

export function Stack({ children }: { children: ReactNode }) {
  return <div className="grid min-w-0 gap-4">{children}</div>;
}

// The page's main column with a narrower one beside it, which stays in view on a wide screen.
export function Columns({ rail, children }: { rail: ReactNode; children: ReactNode }) {
  return (
    <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,1fr)_20rem]">
      <Stack>{children}</Stack>
      <aside className="grid min-w-0 gap-4 xl:sticky xl:top-[calc(var(--bar)+1rem)]">{rail}</aside>
    </div>
  );
}

export function Facts({ items }: { items: ReadonlyArray<{ term: string; detail: ReactNode }> }) {
  return (
    <dl className="flex flex-wrap gap-x-5 gap-y-0.5 text-sm">
      {items.map((item) => (
        <div key={item.term} className="flex gap-1.5">
          <dt className="text-ink-2">{item.term}</dt>
          <dd className="text-ink">{item.detail}</dd>
        </div>
      ))}
    </dl>
  );
}

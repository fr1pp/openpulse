import { Button } from "@ui-sdk/react/button";
import type { ReactNode } from "react";

import { PublicFrame } from "../shell/frame.tsx";
import { ErrorNote } from "../ui/feedback.tsx";
import { Page } from "../ui/page.tsx";

interface AuthPageProps {
  eyebrow: string;
  title: string;
  description?: string;
  error?: string;
  // The way in for people trying the demo, shown under the form in the same card.
  demo: ReactNode;
  footer: ReactNode;
  children: ReactNode;
}

// Both sign-in pages: one card holding the form and the demo shortcuts.
export function AuthPage({
  eyebrow,
  title,
  description,
  error,
  demo,
  footer,
  children,
}: AuthPageProps) {
  return (
    <PublicFrame>
      <div className="grid flex-1 place-items-center py-6">
        <Page width="form">
          <p className="eyebrow">{eyebrow}</p>
          <h1 className="mt-1 text-3xl font-bold tracking-tight">{title}</h1>
          {description && <p className="mt-2 text-ink-2">{description}</p>}
          <div className="mt-6 overflow-hidden box">
            <div className="flex flex-col gap-4 p-6">
              {error && <ErrorNote>{error}</ErrorNote>}
              {children}
            </div>
            <div className="border-t-2 border-edge bg-sunken/45 px-6 py-4">{demo}</div>
          </div>
          <p className="mt-6 text-center text-sm text-ink-2">{footer}</p>
        </Page>
      </div>
    </PublicFrame>
  );
}

interface DemoOption {
  value: string;
  hint: string;
  label: string;
  code?: boolean;
}

export function DemoAccess({
  title,
  options,
  disabled,
  onPick,
}: {
  title: string;
  options: readonly DemoOption[];
  disabled: boolean;
  onPick: (value: string) => void;
}) {
  return (
    <section aria-label={title}>
      <h2 className="eyebrow">{title}</h2>
      <div className="mt-2 grid auto-cols-fr grid-flow-col gap-2">
        {options.map((option) => (
          <Button
            key={option.value}
            disabled={disabled}
            onClick={() => onPick(option.value)}
            className="h-auto flex-col gap-0 py-1.5"
          >
            <span className="text-xs font-normal text-ink-2">{option.hint}</span>{" "}
            <span className={option.code ? "font-mono text-base font-bold tracking-widest" : ""}>
              {option.label}
            </span>
          </Button>
        ))}
      </div>
    </section>
  );
}

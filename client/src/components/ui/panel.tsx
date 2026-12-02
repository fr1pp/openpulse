import {
  ScrollArea,
  ScrollAreaContent,
  ScrollAreaScrollbar,
  ScrollAreaThumb,
  ScrollAreaViewport,
} from "@ui-sdk/react/scroll-area";
import { useId } from "react";
import type { ReactNode } from "react";

import { cx } from "@/lib/format.ts";

interface PanelProps {
  title?: ReactNode;
  // Names the panel for assistive technology when it has no visible title.
  label?: string;
  actions?: ReactNode;
  // Caps the panel at the height left under a page header and scrolls its content.
  fill?: boolean;
  className?: string;
  children: ReactNode;
}

export function Panel({ title, label, actions, fill = false, className, children }: PanelProps) {
  const titleId = useId();

  return (
    <section
      aria-labelledby={title ? titleId : undefined}
      aria-label={title ? undefined : label}
      className={cx(
        "@container overflow-hidden box",
        fill && "flex max-h-112 flex-col xl:max-h-[calc(100svh-var(--bar)-8.75rem)]",
        className,
      )}
    >
      {(title || actions) && (
        <header className="flex min-h-12 flex-wrap items-center justify-between gap-x-4 gap-y-2 border-b-2 border-edge px-inset py-2">
          {title && (
            <h2 id={titleId} className="font-extrabold">
              {title}
            </h2>
          )}
          {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
        </header>
      )}
      {fill ? (
        <ScrollArea className="flex min-h-0 flex-col rounded-none border-0">
          <ScrollAreaViewport
            aria-labelledby={title ? titleId : undefined}
            aria-label={title ? undefined : label}
            className="min-h-0"
          >
            <ScrollAreaContent className="p-0">{children}</ScrollAreaContent>
          </ScrollAreaViewport>
          <ScrollAreaScrollbar orientation="vertical">
            <ScrollAreaThumb />
          </ScrollAreaScrollbar>
        </ScrollArea>
      ) : (
        children
      )}
    </section>
  );
}

export function PanelBody({ className, children }: { className?: string; children: ReactNode }) {
  return <div className={cx("px-inset py-4", className)}>{children}</div>;
}

import { Link } from "@tanstack/react-router";
import { Button } from "@ui-sdk/react/button";

import { PublicHeader } from "./app-shell.tsx";

export function NotFound() {
  return (
    <div className="min-h-dvh">
      <PublicHeader />
      <main className="mx-auto max-w-xl px-6 py-24 text-center">
        <p className="eyebrow">Error 404</p>
        <h1 className="mt-3 text-4xl font-bold tracking-tight">No signal on this page</h1>
        <p className="mt-4 text-ink-2">The page may have moved, or the address may be mistyped.</p>
        <Button
          data-variant="solid"
          data-size="lg"
          render={<Link to="/" />}
          className="mt-8 no-underline"
        >
          Back to the start
        </Button>
      </main>
    </div>
  );
}

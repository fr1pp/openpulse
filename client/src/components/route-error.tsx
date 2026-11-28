import { Link, useRouter } from "@tanstack/react-router";
import type { ErrorComponentProps } from "@tanstack/react-router";
import { Button } from "@ui-sdk/react/button";

import { errorMessage } from "@/lib/api.ts";

export function RouteError({ error, reset }: ErrorComponentProps) {
  const router = useRouter();

  return (
    <main className="mx-auto max-w-xl px-6 py-24 text-center">
      <p className="eyebrow">Something went wrong</p>
      <h1 className="mt-3 text-4xl font-bold tracking-tight">This page didn't load</h1>
      <p role="alert" className="mt-4 text-ink-2">
        {errorMessage(error)}
      </p>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <Button
          data-variant="solid"
          data-size="lg"
          onClick={() => {
            reset();
            void router.invalidate();
          }}
        >
          Try again
        </Button>
        <Button data-size="lg" render={<Link to="/" />} className="no-underline">
          Back to the start
        </Button>
      </div>
    </main>
  );
}

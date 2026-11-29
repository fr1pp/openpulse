import { useRouter } from "@tanstack/react-router";
import type { ErrorComponentProps } from "@tanstack/react-router";
import { Button } from "@ui-sdk/react/button";

import { errorMessage } from "@/lib/api.ts";

import { LinkButton } from "./ui/actions.tsx";
import { Message } from "./ui/feedback.tsx";

export function RouteError({ error, reset }: ErrorComponentProps) {
  const router = useRouter();

  return (
    <Message
      eyebrow="Something went wrong"
      title="This page didn't load"
      actions={
        <>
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
          <LinkButton to="/" size="lg">
            Back to the start
          </LinkButton>
        </>
      }
    >
      <p role="alert">{errorMessage(error)}</p>
    </Message>
  );
}

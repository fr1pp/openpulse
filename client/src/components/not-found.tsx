import { PublicFrame } from "./shell/frame.tsx";
import { LinkButton } from "./ui/actions.tsx";
import { Message } from "./ui/feedback.tsx";

export function NotFound() {
  return (
    <PublicFrame>
      <Message
        eyebrow="Error 404"
        title="No signal on this page"
        actions={
          <LinkButton to="/" variant="solid" size="lg">
            Back to the start
          </LinkButton>
        }
      >
        The page may have moved, or the address may be mistyped.
      </Message>
    </PublicFrame>
  );
}

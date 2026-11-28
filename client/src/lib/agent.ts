import { createAgent, registerTools } from "@ui-sdk/react/agent";
import { confirm } from "@ui-sdk/react/alert-dialog";

/**
 * Lets a browser agent read and operate the interface through its components.
 * Anything marked `data-agent-confirm` is put to the person first.
 */
export const agent = createAgent({
  allow: (step) =>
    step.confirm
      ? confirm({
          title: "Let the assistant do this?",
          description: step.confirm,
          confirmLabel: "Allow",
          cancelLabel: "Don't allow",
        })
      : true,
});

export function connectAgent(): void {
  // The bridge's own `allow` already asks, so the tools don't ask a second time.
  registerTools(agent, { allow: () => true });
}

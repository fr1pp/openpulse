import { Tooltip, TooltipContent, TooltipTrigger } from "@ui-sdk/react/tooltip";
import type { ReactElement } from "react";

// A visible hint for a control that shows only an icon. The hint is kept from assistants:
// they would see it as a second component with the control's name, and couldn't tell which to press.
export function Tip({ label, children }: { label: string; children: ReactElement }) {
  return (
    <Tooltip>
      <TooltipTrigger render={children} />
      <TooltipContent data-agent-hidden>{label}</TooltipContent>
    </Tooltip>
  );
}

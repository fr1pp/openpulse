import { toast } from "@ui-sdk/react/toast";

import { errorMessage } from "./api.ts";
import { useSimulatorCommand } from "./queries.ts";

// Sends a simulator command, and says so when it fails.
export function useSimulatorRun() {
  const command = useSimulatorCommand();
  return (input: Parameters<typeof command.mutateAsync>[0], failure: string) =>
    command.mutateAsync(input).catch((cause: unknown) => {
      toast.error(failure, { description: errorMessage(cause) });
      throw cause;
    });
}

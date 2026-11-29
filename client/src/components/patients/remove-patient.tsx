import { fullName } from "@openpulse/shared";
import type { Patient } from "@openpulse/shared";
import { AlertDialogTrigger } from "@ui-sdk/react/alert-dialog";
import { toast } from "@ui-sdk/react/toast";
import { Trash2 } from "lucide-react";

import { errorMessage } from "@/lib/api.ts";
import { useDeletePatient } from "@/lib/queries.ts";

import { ConfirmAction } from "../ui/confirm-action.tsx";
import { Tip } from "../ui/tip.tsx";

export function RemovePatient({ patient }: { patient: Patient }) {
  const remove = useDeletePatient();
  const name = fullName(patient);

  return (
    <ConfirmAction
      trigger={
        <Tip label="Remove">
          <AlertDialogTrigger aria-label={`Remove ${name}`} data-variant="ghost">
            <Trash2 />
          </AlertDialogTrigger>
        </Tip>
      }
      title={`Remove ${name}?`}
      description="They leave the ward and every list, and their access code stops working. This can't be undone here."
      confirmLabel="Remove patient"
      agentConfirm={`Removes ${name} from the ward and disables their access code.`}
      destructive
      onConfirm={async () => {
        try {
          await remove.mutateAsync(patient.id);
          toast.success(`${name} removed`);
        } catch (cause) {
          toast.error("Couldn't remove the patient", { description: errorMessage(cause) });
          throw cause;
        }
      }}
    />
  );
}

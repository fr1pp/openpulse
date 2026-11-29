import {
  AlertDialog,
  AlertDialogClose,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogTitle,
} from "@ui-sdk/react/alert-dialog";
import type { ReactNode } from "react";

import { DialogActions } from "./actions.tsx";

interface ConfirmActionProps {
  trigger: ReactNode;
  title: string;
  description: ReactNode;
  confirmLabel: string;
  // What an assistant has to ask the person before it may confirm, in their words.
  agentConfirm: string;
  destructive?: boolean;
  onConfirm: () => Promise<unknown>;
}

export function ConfirmAction({
  trigger,
  title,
  description,
  confirmLabel,
  agentConfirm,
  destructive = false,
  onConfirm,
}: ConfirmActionProps) {
  return (
    <AlertDialog>
      {trigger}
      <AlertDialogContent>
        <AlertDialogTitle>{title}</AlertDialogTitle>
        <AlertDialogDescription>{description}</AlertDialogDescription>
        <DialogActions>
          <AlertDialogClose>Cancel</AlertDialogClose>
          <AlertDialogClose
            value="confirm"
            data-variant={destructive ? "destructive" : "solid"}
            data-agent-confirm={agentConfirm}
            action={onConfirm}
          >
            {confirmLabel}
          </AlertDialogClose>
        </DialogActions>
      </AlertDialogContent>
    </AlertDialog>
  );
}

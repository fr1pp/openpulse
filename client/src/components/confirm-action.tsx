import {
  AlertDialog,
  AlertDialogClose,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogTitle,
} from "@ui-sdk/react/alert-dialog";
import type { ReactNode } from "react";

interface ConfirmActionProps {
  /** An `AlertDialogTrigger`. */
  trigger: ReactNode;
  title: string;
  description: ReactNode;
  confirmLabel: string;
  /** What an assistant has to ask the person before it may confirm, in their words. */
  agentConfirm: string;
  destructive?: boolean;
  onConfirm: () => Promise<unknown>;
}

/** A question in front of an action that is hard to undo. */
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
      <AlertDialogContent className="w-[min(28rem,calc(100vw-2rem))]">
        <AlertDialogTitle>{title}</AlertDialogTitle>
        <AlertDialogDescription>{description}</AlertDialogDescription>
        <div className="mt-2 flex flex-wrap justify-end gap-2">
          <AlertDialogClose>Cancel</AlertDialogClose>
          <AlertDialogClose
            value="confirm"
            data-variant={destructive ? "destructive" : "solid"}
            data-agent-confirm={agentConfirm}
            action={onConfirm}
          >
            {confirmLabel}
          </AlertDialogClose>
        </div>
      </AlertDialogContent>
    </AlertDialog>
  );
}

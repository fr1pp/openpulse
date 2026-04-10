import { useForm } from "@tanstack/react-form";
import { TriangleAlert } from "lucide-react";
import { useState } from "react";

import { useDeletePatient } from "@/api/mutations/patients";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import {
  Drawer,
  DrawerClose,
  DrawerContent,
  DrawerDescription,
  DrawerFooter,
  DrawerHeader,
  DrawerTitle,
} from "@/components/ui/drawer";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useMediaQuery } from "@/hooks/use-media-query";
import { joinFormErrors } from "@/lib/form-errors";

interface DeletePatientDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  patient: {
    id: number;
    firstName: string;
    lastName: string;
  } | null;
}

export function DeletePatientDialog({ open, onOpenChange, patient }: DeletePatientDialogProps) {
  const deletePatient = useDeletePatient();
  const isDesktop = useMediaQuery("(min-width: 768px)");

  const fullName = patient ? `${patient.firstName} ${patient.lastName}` : "";

  const form = useForm({
    defaultValues: { confirmName: "" },
    onSubmit: async ({ value }) => {
      if (!patient || value.confirmName !== fullName) return;
      await deletePatient.mutateAsync(patient.id);
      form.reset();
      onOpenChange(false);
    },
  });

  const [isConfirmed, setIsConfirmed] = useState(false);

  function handleOpenChange(isOpen: boolean) {
    if (!isOpen) {
      form.reset();
      setIsConfirmed(false);
    }
    onOpenChange(isOpen);
  }

  const confirmInput = (
    <form.Field
      name="confirmName"
      validators={{
        onChange: ({ value }) =>
          value.length > 0 && value !== fullName
            ? `Type "${fullName}" exactly to confirm`
            : undefined,
      }}
      listeners={{
        onChange: ({ value }) => setIsConfirmed(value === fullName),
      }}
    >
      {(field) => (
        <div className="space-y-2">
          {(() => {
            const showError =
              field.state.meta.errors.length > 0 &&
              (field.state.meta.isTouched || form.state.submissionAttempts > 0);

            return (
              <>
                <Label htmlFor={field.name} className="text-sm font-normal text-muted-foreground">
                  Type <span className="font-mono font-semibold text-foreground">{fullName}</span>{" "}
                  to confirm:
                </Label>
                <Input
                  id={field.name}
                  value={field.state.value}
                  onBlur={field.handleBlur}
                  onChange={(e) => field.handleChange(e.target.value)}
                  placeholder={fullName}
                  aria-label="Confirm patient name"
                  aria-invalid={showError}
                />
                {showError && (
                  <p className="text-sm text-destructive">
                    {joinFormErrors(field.state.meta.errors)}
                  </p>
                )}
              </>
            );
          })()}
        </div>
      )}
    </form.Field>
  );

  if (isDesktop) {
    return (
      <AlertDialog open={open} onOpenChange={handleOpenChange}>
        <AlertDialogContent className="sm:max-w-md">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              e.stopPropagation();
              void form.handleSubmit();
            }}
          >
            <AlertDialogHeader>
              <div className="mb-1 flex items-center gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-destructive/10">
                  <TriangleAlert className="size-5 text-destructive" />
                </div>
                <AlertDialogTitle className="text-lg text-destructive">
                  Delete Patient
                </AlertDialogTitle>
              </div>
              <AlertDialogDescription className="text-sm leading-relaxed text-muted-foreground">
                This action cannot be undone. Patient{" "}
                <span className="font-semibold text-foreground">{fullName}</span> will be removed
                from all views and their access code will stop working.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <div className="py-3">{confirmInput}</div>
            <AlertDialogFooter>
              <AlertDialogCancel>Cancel</AlertDialogCancel>
              <AlertDialogAction
                type="submit"
                variant="destructive"
                disabled={!isConfirmed || deletePatient.isPending}
              >
                {deletePatient.isPending ? "Deleting..." : "Delete Patient"}
              </AlertDialogAction>
            </AlertDialogFooter>
          </form>
        </AlertDialogContent>
      </AlertDialog>
    );
  }

  return (
    <Drawer open={open} onOpenChange={handleOpenChange}>
      <DrawerContent>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            e.stopPropagation();
            void form.handleSubmit();
          }}
        >
          <DrawerHeader className="text-left">
            <DrawerTitle className="text-destructive">Delete Patient</DrawerTitle>
            <DrawerDescription>
              This action cannot be undone. Patient{" "}
              <span className="font-semibold text-foreground">{fullName}</span> will be removed from
              all views and their access code will stop working.
            </DrawerDescription>
          </DrawerHeader>
          <div className="px-4 py-3">{confirmInput}</div>
          <DrawerFooter className="pt-4">
            <Button
              type="submit"
              variant="destructive"
              disabled={!isConfirmed || deletePatient.isPending}
            >
              {deletePatient.isPending ? "Deleting..." : "Delete Patient"}
            </Button>
            <DrawerClose asChild>
              <Button variant="outline">Cancel</Button>
            </DrawerClose>
          </DrawerFooter>
        </form>
      </DrawerContent>
    </Drawer>
  );
}

import { useForm } from "@tanstack/react-form";

import { useUpdatePatient } from "@/api/mutations/patients";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useMediaQuery } from "@/hooks/use-media-query";
import { joinFormErrors } from "@/lib/form-errors";
import { patientFormSchema } from "@/lib/patient-schema";

interface EditPatientDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  patient: {
    id: number;
    firstName: string;
    lastName: string;
    dateOfBirth: string;
    gender: string;
  } | null;
}

function EditPatientFormContent({
  patient,
  onOpenChange,
  isDesktop,
}: {
  patient: NonNullable<EditPatientDialogProps["patient"]>;
  onOpenChange: (open: boolean) => void;
  isDesktop: boolean;
}) {
  const updatePatient = useUpdatePatient(patient.id);

  const form = useForm({
    defaultValues: {
      firstName: patient.firstName,
      lastName: patient.lastName,
      dateOfBirth: patient.dateOfBirth,
      gender: patient.gender,
    },
    onSubmit: async ({ value }) => {
      await updatePatient.mutateAsync(value);
      onOpenChange(false);
    },
  });

  const fields = (
    <>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <form.Field name="firstName" validators={{ onSubmit: patientFormSchema.shape.firstName }}>
          {(field) => (
            <div className="flex flex-col gap-2">
              {(() => {
                const showError =
                  field.state.meta.errors.length > 0 &&
                  (field.state.meta.isTouched || form.state.submissionAttempts > 0);

                return (
                  <>
                    <Label htmlFor={`edit-${field.name}`}>First Name</Label>
                    <Input
                      id={`edit-${field.name}`}
                      autoComplete="given-name"
                      value={field.state.value}
                      onBlur={field.handleBlur}
                      onChange={(e) => field.handleChange(e.target.value)}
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
        <form.Field name="lastName" validators={{ onSubmit: patientFormSchema.shape.lastName }}>
          {(field) => (
            <div className="flex flex-col gap-2">
              {(() => {
                const showError =
                  field.state.meta.errors.length > 0 &&
                  (field.state.meta.isTouched || form.state.submissionAttempts > 0);

                return (
                  <>
                    <Label htmlFor={`edit-${field.name}`}>Last Name</Label>
                    <Input
                      id={`edit-${field.name}`}
                      autoComplete="family-name"
                      value={field.state.value}
                      onBlur={field.handleBlur}
                      onChange={(e) => field.handleChange(e.target.value)}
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
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <form.Field
          name="dateOfBirth"
          validators={{ onSubmit: patientFormSchema.shape.dateOfBirth }}
        >
          {(field) => (
            <div className="flex flex-col gap-2">
              {(() => {
                const showError =
                  field.state.meta.errors.length > 0 &&
                  (field.state.meta.isTouched || form.state.submissionAttempts > 0);

                return (
                  <>
                    <Label htmlFor={`edit-${field.name}`}>Date of Birth</Label>
                    <Input
                      id={`edit-${field.name}`}
                      type="date"
                      max={new Date().toISOString().split("T")[0]}
                      autoComplete="bday"
                      value={field.state.value}
                      onBlur={field.handleBlur}
                      onChange={(e) => field.handleChange(e.target.value)}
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
        <form.Field name="gender" validators={{ onSubmit: patientFormSchema.shape.gender }}>
          {(field) => (
            <div className="flex flex-col gap-2">
              {(() => {
                const showError =
                  field.state.meta.errors.length > 0 &&
                  (field.state.meta.isTouched || form.state.submissionAttempts > 0);

                return (
                  <>
                    <Label>Gender</Label>
                    <Select
                      value={field.state.value}
                      onValueChange={(val) => field.handleChange(val)}
                    >
                      <SelectTrigger className="w-full" aria-invalid={showError}>
                        <SelectValue placeholder="Select gender" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="male">Male</SelectItem>
                        <SelectItem value="female">Female</SelectItem>
                        <SelectItem value="other">Other</SelectItem>
                      </SelectContent>
                    </Select>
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
      </div>
    </>
  );

  if (isDesktop) {
    return (
      <form
        onSubmit={(e) => {
          e.preventDefault();
          e.stopPropagation();
          void form.handleSubmit();
        }}
        className="space-y-5"
      >
        {fields}
        <DialogFooter className="pt-3">
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button type="submit" disabled={updatePatient.isPending}>
            {updatePatient.isPending ? "Saving..." : "Save Changes"}
          </Button>
        </DialogFooter>
      </form>
    );
  }

  return (
    <>
      <form
        id="edit-patient-form"
        onSubmit={(e) => {
          e.preventDefault();
          e.stopPropagation();
          void form.handleSubmit();
        }}
        className="space-y-5 px-4"
      >
        {fields}
      </form>
      <DrawerFooter className="pt-4">
        <Button type="submit" form="edit-patient-form" disabled={updatePatient.isPending}>
          {updatePatient.isPending ? "Saving..." : "Save Changes"}
        </Button>
        <DrawerClose asChild>
          <Button variant="outline">Cancel</Button>
        </DrawerClose>
      </DrawerFooter>
    </>
  );
}

export function EditPatientDialog({ open, onOpenChange, patient }: EditPatientDialogProps) {
  const isDesktop = useMediaQuery("(min-width: 768px)");

  if (isDesktop) {
    return (
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Edit Patient</DialogTitle>
            <DialogDescription>Update the patient's demographic information.</DialogDescription>
          </DialogHeader>
          {patient && (
            <EditPatientFormContent
              key={patient.id}
              patient={patient}
              onOpenChange={onOpenChange}
              isDesktop={isDesktop}
            />
          )}
        </DialogContent>
      </Dialog>
    );
  }

  return (
    <Drawer open={open} onOpenChange={onOpenChange}>
      <DrawerContent>
        <DrawerHeader className="text-left">
          <DrawerTitle>Edit Patient</DrawerTitle>
          <DrawerDescription>Update the patient's demographic information.</DrawerDescription>
        </DrawerHeader>
        {patient && (
          <EditPatientFormContent
            key={patient.id}
            patient={patient}
            onOpenChange={onOpenChange}
            isDesktop={isDesktop}
          />
        )}
      </DrawerContent>
    </Drawer>
  );
}

import { useForm } from "@tanstack/react-form";

import { useCreatePatient } from "@/api/mutations/patients";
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

interface CreatePatientDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onCreated: (patient: {
    firstName: string;
    lastName: string;
    accessCode: string;
    qrCodeData: string;
  }) => void;
}

export function CreatePatientDialog({ open, onOpenChange, onCreated }: CreatePatientDialogProps) {
  const createPatient = useCreatePatient();
  const isDesktop = useMediaQuery("(min-width: 768px)");

  const form = useForm({
    defaultValues: {
      firstName: "",
      lastName: "",
      dateOfBirth: "",
      gender: "" as string,
    },
    onSubmit: async ({ value }) => {
      const result = await createPatient.mutateAsync(value);
      form.reset();
      onOpenChange(false);
      onCreated({
        firstName: result.firstName,
        lastName: result.lastName,
        accessCode: result.accessCode,
        qrCodeData: result.qrCodeData,
      });
    },
  });

  const handleOpenChange = (isOpen: boolean) => {
    form.reset();
    onOpenChange(isOpen);
  };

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
                    <Label htmlFor={`create-${field.name}`}>First Name</Label>
                    <Input
                      id={`create-${field.name}`}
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
                    <Label htmlFor={`create-${field.name}`}>Last Name</Label>
                    <Input
                      id={`create-${field.name}`}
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
                    <Label htmlFor={`create-${field.name}`}>Date of Birth</Label>
                    <Input
                      id={`create-${field.name}`}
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
      <Dialog open={open} onOpenChange={handleOpenChange}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Add Patient</DialogTitle>
            <DialogDescription>
              Enter the patient's details. An access code and QR card will be generated
              automatically.
            </DialogDescription>
          </DialogHeader>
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
              <Button type="button" variant="outline" onClick={() => handleOpenChange(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={createPatient.isPending}>
                {createPatient.isPending ? "Creating..." : "Create Patient"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    );
  }

  return (
    <Drawer open={open} onOpenChange={handleOpenChange}>
      <DrawerContent>
        <DrawerHeader className="text-left">
          <DrawerTitle>Add Patient</DrawerTitle>
          <DrawerDescription>
            Enter the patient's details. An access code and QR card will be generated automatically.
          </DrawerDescription>
        </DrawerHeader>
        <form
          id="create-patient-form"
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
          <Button type="submit" form="create-patient-form" disabled={createPatient.isPending}>
            {createPatient.isPending ? "Creating..." : "Create Patient"}
          </Button>
          <DrawerClose asChild>
            <Button variant="outline">Cancel</Button>
          </DrawerClose>
        </DrawerFooter>
      </DrawerContent>
    </Drawer>
  );
}

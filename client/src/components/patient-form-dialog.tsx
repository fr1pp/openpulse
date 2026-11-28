import { fullName, GENDERS, patientInputSchema } from "@openpulse/shared";
import type { Patient, PatientDetail } from "@openpulse/shared";
import { Button } from "@ui-sdk/react/button";
import { DateInput } from "@ui-sdk/react/date-input";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
} from "@ui-sdk/react/dialog";
import { Field, FieldDescription, FieldError, FieldLabel } from "@ui-sdk/react/field";
import { Input } from "@ui-sdk/react/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectItemIndicator,
  SelectTrigger,
  SelectValue,
} from "@ui-sdk/react/select";
import { toast } from "@ui-sdk/react/toast";
import { LoaderCircle } from "lucide-react";
import { useState } from "react";
import type { ReactNode, SubmitEventHandler } from "react";

import { ApiFailure, errorMessage } from "@/lib/api.ts";
import { capitalize } from "@/lib/format.ts";
import { useCreatePatient, useUpdatePatient } from "@/lib/queries.ts";

import { ErrorNote } from "./page.tsx";
import { Tip } from "./tip.tsx";

const GENDER_ITEMS = GENDERS.map((value) => ({ value, label: capitalize(value) }));

interface PatientFormDialogProps {
  patient?: Patient;
  trigger: ReactNode;
  triggerLabel?: string;
  triggerVariant?: "solid" | "ghost";
  tip?: string;
  onSaved?: (patient: PatientDetail) => void;
}

export function PatientFormDialog({
  patient,
  trigger,
  triggerLabel,
  triggerVariant,
  tip,
  onSaved,
}: PatientFormDialogProps) {
  const [open, setOpen] = useState(false);
  const opener = (
    <DialogTrigger aria-label={triggerLabel} data-variant={triggerVariant}>
      {trigger}
    </DialogTrigger>
  );

  return (
    <Dialog open={open} onOpenChange={setOpen} presentation="auto">
      {tip ? <Tip label={tip}>{opener}</Tip> : opener}
      <DialogContent className="w-[min(30rem,calc(100vw-2rem))]">
        <DialogTitle>{patient ? `Edit ${fullName(patient)}` : "Add a patient"}</DialogTitle>
        <DialogDescription>
          {patient
            ? "Changes show on the ward straight away."
            : "An access code and QR card are made when you save."}
        </DialogDescription>
        <PatientForm
          patient={patient}
          onSaved={(saved) => {
            setOpen(false);
            onSaved?.(saved);
          }}
        />
      </DialogContent>
    </Dialog>
  );
}

function PatientForm({
  patient,
  onSaved,
}: {
  patient?: Patient;
  onSaved: (patient: PatientDetail) => void;
}) {
  const create = useCreatePatient();
  const update = useUpdatePatient(patient?.id ?? 0);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [failure, setFailure] = useState<string | null>(null);
  const pending = create.isPending || update.isPending;
  const [today] = useState(() => new Date().toISOString().slice(0, 10));

  const clear = (field: string) => () =>
    setErrors((current) => {
      if (!(field in current)) return current;
      const { [field]: _, ...rest } = current;
      return rest;
    });

  const onSubmit: SubmitEventHandler<HTMLFormElement> = async (event) => {
    event.preventDefault();
    const parsed = patientInputSchema.safeParse(
      Object.fromEntries(new FormData(event.currentTarget)),
    );
    if (!parsed.success) {
      const found: Record<string, string> = {};
      for (const issue of parsed.error.issues) found[String(issue.path[0])] ??= issue.message;
      setErrors(found);
      const form = event.currentTarget;
      requestAnimationFrame(() =>
        form.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus(),
      );
      return;
    }
    setFailure(null);
    try {
      const saved = await (patient ? update : create).mutateAsync(parsed.data);
      toast.success(patient ? `${fullName(saved)} updated` : `${fullName(saved)} added`);
      onSaved(saved);
    } catch (cause) {
      if (cause instanceof ApiFailure && Object.keys(cause.fields).length > 0) {
        setErrors(cause.fields);
      } else {
        setFailure(errorMessage(cause));
      }
    }
  };

  const invalid = (field: string) => (errors[field] ? true : undefined);
  const error = (field: string) => errors[field] && <FieldError match>{errors[field]}</FieldError>;

  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
      {failure && <ErrorNote>{failure}</ErrorNote>}
      <div className="grid gap-4 sm:grid-cols-2">
        <Field name="firstName" invalid={invalid("firstName")}>
          <FieldLabel>First name</FieldLabel>
          <Input
            defaultValue={patient?.firstName}
            autoComplete="off"
            required
            onValueChange={clear("firstName")}
          />
          {error("firstName")}
        </Field>
        <Field name="lastName" invalid={invalid("lastName")}>
          <FieldLabel>Last name</FieldLabel>
          <Input
            defaultValue={patient?.lastName}
            autoComplete="off"
            required
            onValueChange={clear("lastName")}
          />
          {error("lastName")}
        </Field>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field name="dateOfBirth" invalid={invalid("dateOfBirth")}>
          <FieldLabel>Date of birth</FieldLabel>
          <DateInput
            defaultValue={patient?.dateOfBirth}
            max={today}
            required
            onValueChange={clear("dateOfBirth")}
          />
          {error("dateOfBirth")}
        </Field>
        <Field name="gender" invalid={invalid("gender")}>
          <FieldLabel>Gender</FieldLabel>
          <Select
            items={GENDER_ITEMS}
            defaultValue={patient?.gender}
            placeholder="Choose"
            required
            onValueChange={clear("gender")}
          >
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {GENDER_ITEMS.map((item) => (
                <SelectItem key={item.value} value={item.value}>
                  {item.label}
                  <SelectItemIndicator />
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          {error("gender")}
        </Field>
      </div>
      <Field name="primaryCondition" invalid={invalid("primaryCondition")}>
        <FieldLabel>Primary condition</FieldLabel>
        <Input
          defaultValue={patient?.primaryCondition ?? ""}
          maxLength={120}
          autoComplete="off"
          onValueChange={clear("primaryCondition")}
        />
        <FieldDescription>Optional. Shown beside the name on the ward.</FieldDescription>
        {error("primaryCondition")}
      </Field>
      <div className="mt-2 flex flex-wrap justify-end gap-2">
        <DialogClose>Cancel</DialogClose>
        <Button type="submit" data-variant="solid" disabled={pending} focusableWhenDisabled>
          {pending && <LoaderCircle aria-hidden="true" className="spin" />}
          {patient ? "Save changes" : "Add patient"}
        </Button>
      </div>
    </form>
  );
}

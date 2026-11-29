import { Field, FieldError, FieldLabel } from "@ui-sdk/react/field";
import { Input } from "@ui-sdk/react/input";
import {
  PasswordInput,
  PasswordInputControl,
  PasswordInputToggle,
} from "@ui-sdk/react/password-input";
import type { SubmitEventHandler } from "react";

import { SubmitButton } from "../ui/actions.tsx";
import { Form } from "../ui/form.tsx";

export function ClinicianForm({
  pending,
  onSubmit,
}: {
  pending: boolean;
  onSubmit: (email: string, password: string) => void;
}) {
  const submit: SubmitEventHandler<HTMLFormElement> = (event) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const email = form.get("email");
    const password = form.get("password");
    if (typeof email === "string" && typeof password === "string") onSubmit(email, password);
  };

  return (
    <Form onSubmit={submit}>
      <Field name="email">
        <FieldLabel>Email address</FieldLabel>
        <Input type="email" autoComplete="username" required />
        <FieldError match="valueMissing">Enter your email address.</FieldError>
        <FieldError match="typeMismatch">Enter an email address like name@example.com.</FieldError>
      </Field>
      <Field>
        <FieldLabel>Password</FieldLabel>
        <PasswordInput name="password" autoComplete="current-password" required>
          <PasswordInputControl />
          <PasswordInputToggle aria-label="Show password" />
        </PasswordInput>
        <FieldError match="valueMissing">Enter your password.</FieldError>
      </Field>
      <SubmitButton pending={pending} size="lg">
        Sign in
      </SubmitButton>
    </Form>
  );
}

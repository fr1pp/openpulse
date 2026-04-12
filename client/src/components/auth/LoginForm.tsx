import { useForm } from "@tanstack/react-form";
import { useId } from "react";
import { z } from "zod";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Spinner } from "@/components/ui/spinner";
import { joinFormErrors } from "@/lib/form-errors";

interface LoginFormProps {
  onSubmit: (email: string, password: string) => void;
  isPending: boolean;
  error: string | null;
}

export function LoginForm({ onSubmit, isPending, error }: LoginFormProps) {
  const errorId = useId();

  const form = useForm({
    defaultValues: {
      email: "",
      password: "",
    },
    onSubmit: async ({ value }) => {
      onSubmit(value.email, value.password);
    },
  });

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        e.stopPropagation();
        void form.handleSubmit();
      }}
      className="flex flex-col gap-5"
      aria-describedby={error ? errorId : undefined}
      noValidate
    >
      {error && (
        <div
          id={errorId}
          role="alert"
          aria-live="polite"
          className="rounded-lg bg-destructive/10 px-4 py-3 text-sm text-destructive"
        >
          {error}
        </div>
      )}

      <form.Field
        name="email"
        validators={{
          onBlur: z.email({ message: "Enter a valid email address" }).min(1, "Email is required"),
        }}
      >
        {(field) => (
          <div className="flex flex-col gap-2">
            {(() => {
              const showError =
                field.state.meta.errors.length > 0 &&
                (field.state.meta.isTouched || form.state.submissionAttempts > 0);

              return (
                <>
                  <Label htmlFor={field.name}>Email address</Label>
                  <Input
                    id={field.name}
                    name={field.name}
                    type="email"
                    autoComplete="email"
                    placeholder="name@example.com"
                    value={field.state.value}
                    onBlur={field.handleBlur}
                    onChange={(e) => field.handleChange(e.target.value)}
                    disabled={isPending}
                    aria-required="true"
                    aria-invalid={showError}
                    className="h-9"
                  />
                  {showError && (
                    <p className="text-sm text-destructive" role="alert">
                      {joinFormErrors(field.state.meta.errors)}
                    </p>
                  )}
                </>
              );
            })()}
          </div>
        )}
      </form.Field>

      <form.Field
        name="password"
        validators={{
          onBlur: z.string().min(1, "Password is required"),
        }}
      >
        {(field) => (
          <div className="flex flex-col gap-2">
            {(() => {
              const showError =
                field.state.meta.errors.length > 0 &&
                (field.state.meta.isTouched || form.state.submissionAttempts > 0);

              return (
                <>
                  <Label htmlFor={field.name}>Password</Label>
                  <Input
                    id={field.name}
                    name={field.name}
                    type="password"
                    autoComplete="current-password"
                    placeholder="••••••••"
                    value={field.state.value}
                    onBlur={field.handleBlur}
                    onChange={(e) => field.handleChange(e.target.value)}
                    disabled={isPending}
                    aria-required="true"
                    aria-invalid={showError}
                    className="h-9"
                  />
                  {showError && (
                    <p className="text-sm text-destructive" role="alert">
                      {joinFormErrors(field.state.meta.errors)}
                    </p>
                  )}
                </>
              );
            })()}
          </div>
        )}
      </form.Field>

      <Button type="submit" disabled={isPending} size="lg" className="mt-2 w-full gap-2 !transition-none">
        {isPending && <Spinner className="size-4" aria-hidden="true" />}
        {isPending ? "Signing in…" : "Sign in"}
      </Button>
    </form>
  );
}

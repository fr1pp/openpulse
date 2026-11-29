import { createLink } from "@tanstack/react-router";
import { Button } from "@ui-sdk/react/button";
import { LoaderCircle } from "lucide-react";
import type { ComponentProps, ReactNode } from "react";

interface Look {
  variant?: "solid" | "ghost" | "link";
  size?: "lg";
}

function ButtonAnchor({ variant, size, children, ...anchor }: ComponentProps<"a"> & Look) {
  return (
    <Button data-variant={variant} data-size={size} render={<a {...anchor} />}>
      {children}
    </Button>
  );
}

// A router link that looks like a button.
export const LinkButton = createLink(ButtonAnchor);

export function SubmitButton({
  pending,
  size,
  children,
}: {
  pending: boolean;
  size?: "lg";
  children: ReactNode;
}) {
  return (
    <Button
      type="submit"
      data-variant="solid"
      data-size={size}
      disabled={pending}
      focusableWhenDisabled
    >
      {pending && <LoaderCircle className="animate-spin" />}
      {children}
    </Button>
  );
}

export function DialogActions({ children }: { children: ReactNode }) {
  return <div className="mt-2 flex flex-wrap justify-end gap-2">{children}</div>;
}

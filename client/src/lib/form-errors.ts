export function getFormErrorMessage(error: unknown): string {
  if (typeof error === "string") return error;
  if (error instanceof Error) return error.message;
  if (
    typeof error === "object" &&
    error !== null &&
    "message" in error &&
    typeof error.message === "string"
  ) {
    return error.message;
  }

  return "";
}

export function joinFormErrors(errors: unknown[]): string {
  return errors.map(getFormErrorMessage).filter(Boolean).join(", ");
}

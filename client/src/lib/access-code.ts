import { accessCodeSchema } from "@openpulse/shared";

/** A scanned card holds the sign-in link; a bare code is accepted too. */
export function codeFromScan(text: string): string | null {
  let candidate = text;
  try {
    candidate = new URL(text).searchParams.get("code") ?? "";
  } catch {
    // Not a link, so the text itself may be the code.
  }
  const parsed = accessCodeSchema.safeParse(candidate);
  return parsed.success ? parsed.data : null;
}

import type { ApiError } from "@openpulse/shared";
import type { Context } from "hono";
import type { z } from "zod";

export class RequestError extends Error {
  constructor(
    readonly status: 400 | 404,
    readonly body: ApiError,
  ) {
    super(body.error);
  }
}

export const notFound = (error = "Not found") => new RequestError(404, { error });

function fieldErrors(error: z.ZodError): ApiError {
  const fields: Record<string, string> = {};
  let general: string | undefined;
  for (const issue of error.issues) {
    const path = issue.path.join(".");
    if (!path) general ??= issue.message;
    else fields[path] ??= issue.message;
  }
  if (Object.keys(fields).length === 0) return { error: general ?? "That request isn't valid" };
  return { error: general ?? "Check the highlighted fields", fields };
}

/** Parses a JSON body with `schema`, or throws the 400 the client should see. */
export async function readBody<Schema extends z.ZodType>(
  c: Context,
  schema: Schema,
  options: { optional?: boolean } = {},
): Promise<z.output<Schema>> {
  let raw: unknown;
  try {
    const text = await c.req.text();
    raw = text === "" && options.optional ? {} : JSON.parse(text);
  } catch {
    throw new RequestError(400, { error: "Send the request as JSON" });
  }
  const result = schema.safeParse(raw);
  if (!result.success) throw new RequestError(400, fieldErrors(result.error));
  return result.data;
}

/**
 * Whether an `Origin` header names the host this request was sent to. Hosts are compared, not
 * whole origins: behind a TLS-terminating proxy the request is http while the page is https.
 */
export function sameHost(origin: string, requestUrl: string): boolean {
  return URL.parse(origin)?.host === new URL(requestUrl).host;
}

export function idParam(c: Context, name: string): number {
  const value = c.req.param(name) ?? "";
  if (!/^[1-9]\d{0,14}$/.test(value)) throw notFound();
  return Number(value);
}

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { createMemoryHistory, createRouter, RouterProvider } from "@tanstack/react-router";
import { render } from "@testing-library/react";
import type { ReactElement } from "react";
import { vi } from "vitest";

import { routeTree } from "@/routeTree.gen.ts";

type Handler = (body: unknown) => unknown;

export interface Call {
  key: string;
  body: unknown;
}

/**
 * Stands in for the API. Keys look like "GET /patients"; a handler returns the JSON body,
 * or a `Response` for anything other than a 200.
 */
export function mockApi(handlers: Record<string, Handler>): Call[] {
  const calls: Call[] = [];
  vi.stubGlobal(
    "fetch",
    vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = new URL(String(input), "http://localhost");
      const key = `${init?.method ?? "GET"} ${url.pathname.replace(/^\/api/, "")}`;
      const body: unknown = typeof init?.body === "string" ? JSON.parse(init.body) : undefined;
      calls.push({ key, body });
      const handler = handlers[key];
      if (!handler) return Response.json({ error: `No mock for ${key}` }, { status: 404 });
      const result = handler(body);
      return result instanceof Response ? result : Response.json(result ?? null);
    }),
  );
  return calls;
}

export const fail = (status: number, error: string, fields?: Record<string, string>) =>
  Response.json({ error, fields }, { status });

function testQueryClient(): QueryClient {
  return new QueryClient({ defaultOptions: { queries: { retry: false } } });
}

/** Renders one component with the providers its hooks need. */
export function renderWithQuery(ui: ReactElement) {
  const queryClient = testQueryClient();
  return {
    queryClient,
    ...render(<QueryClientProvider client={queryClient}>{ui}</QueryClientProvider>),
  };
}

/** Renders the whole app at a path, routes and guards included. */
export function renderApp(path: string) {
  const queryClient = testQueryClient();
  const router = createRouter({
    routeTree,
    context: { queryClient },
    history: createMemoryHistory({ initialEntries: [path] }),
  });
  return {
    router,
    queryClient,
    ...render(
      <QueryClientProvider client={queryClient}>
        <RouterProvider router={router} />
      </QueryClientProvider>,
    ),
  };
}

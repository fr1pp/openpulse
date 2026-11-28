import { QueryCache, QueryClient } from "@tanstack/react-query";

import { ApiFailure } from "./api.ts";
import { keys } from "./queries.ts";

export const queryClient: QueryClient = new QueryClient({
  queryCache: new QueryCache({
    onError: (error) => {
      // A 401 on any request means the session ended; clearing the user sends them to sign in.
      if (error instanceof ApiFailure && error.status === 401) {
        queryClient.setQueryData(keys.me, null);
      }
    },
  }),
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      refetchOnWindowFocus: false,
      retry: (failures, error) =>
        failures < 2 && !(error instanceof ApiFailure && error.status >= 400 && error.status < 500),
    },
  },
});

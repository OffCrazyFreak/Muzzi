"use client";

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ReactQueryDevtools } from "@tanstack/react-query-devtools";
import { useState, type ReactNode } from "react";

interface IReactQueryProviderProps {
  children: ReactNode;
}

export default function ReactQueryProvider({
  children,
}: IReactQueryProviderProps) {
  // Created in state, not at module scope: a client shared across requests
  // would leak one visitor's queue into another's, and this will be hosted.
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: { staleTime: 30_000, retry: 1 },
        },
      }),
  );

  return (
    <QueryClientProvider client={queryClient}>
      {children}
      {/* Dropped from the production bundle by the bundler, so this costs
          nothing shipped and makes the cache legible while building. */}
      {process.env.NODE_ENV === "development" ? (
        <ReactQueryDevtools initialIsOpen={false} />
      ) : null}
    </QueryClientProvider>
  );
}

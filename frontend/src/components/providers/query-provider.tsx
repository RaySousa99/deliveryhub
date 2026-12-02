"use client";

import { QueryClient, QueryClientProvider, HydrationBoundary, type DehydratedState } from "@tanstack/react-query";
import { useState } from "react";

export function QueryProvider({ children, initialState }: { children: React.ReactNode; initialState?: DehydratedState }) {
  const [queryClient] = useState(() => new QueryClient());
  return <QueryClientProvider client={queryClient}><HydrationBoundary state={initialState}>{children}</HydrationBoundary></QueryClientProvider>;
}

"use client";

import type { ReactNode } from "react";

import CommandPalette from "@/components/custom/command-palette";
import ReactQueryProvider from "@/app/providers/react-query-provider";
import ToasterProvider from "@/app/providers/toaster-provider";

interface IProvidersProps {
  children: ReactNode;
}

export default function Providers({ children }: IProvidersProps) {
  return (
    <ReactQueryProvider>
      {children}
      <CommandPalette />
      <ToasterProvider />
    </ReactQueryProvider>
  );
}

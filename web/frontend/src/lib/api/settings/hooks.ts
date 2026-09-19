"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import { SETTINGS_QUERY_KEYS } from "@/lib/api/settings/keys";
import { getKeys, importHints, setKey } from "@/lib/api/settings/queries";

export function useApiKeys() {
  return useQuery({ queryKey: SETTINGS_QUERY_KEYS.keys, queryFn: getKeys });
}

export function useSetKey() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ key, value }: { key: string; value: string }) =>
      setKey(key, value),
    onSuccess: (result) => {
      toast.success(`${result.key} ${result.state}`);
      queryClient.invalidateQueries({ queryKey: SETTINGS_QUERY_KEYS.keys });
    },
  });
}

export function useImportHints() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (file: File) => importHints(file),
    onSuccess: (result) => {
      toast.success(`Merged ${result.imported} answers`, {
        description: `hints.tsv now holds ${result.total}.`,
      });
      queryClient.invalidateQueries({ queryKey: ["review"] });
    },
    onError: (error) => {
      toast.error("Could not import", {
        description:
          error instanceof Error ? error.message : "That file was not read.",
      });
    },
  });
}

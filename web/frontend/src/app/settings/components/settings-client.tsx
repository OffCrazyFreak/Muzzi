"use client";

import ApiKeyField from "@/app/settings/components/api-key-field";
import HintsTransfer from "@/app/settings/components/hints-transfer";
import { Skeleton } from "@/components/ui/skeleton";
import { useApiKeys } from "@/lib/api/settings/hooks";

export default function SettingsClient() {
  const { data, isLoading } = useApiKeys();

  return (
    <div className="space-y-8">
      <section>
        <h2 className="text-lg font-medium">API keys</h2>
        <p className="text-muted-foreground mt-1 text-sm">
          Written to{" "}
          <code className="font-mono text-xs">config/secrets.json</code>. Once
          set, a key is never sent back to this page, only whether it is there.
        </p>
        {isLoading ? (
          <Skeleton className="mt-3 h-40 w-full" />
        ) : (
          <ul className="mt-3 space-y-3">
            {data?.keys.map((entry) => (
              <ApiKeyField key={entry.key} entry={entry} />
            ))}
          </ul>
        )}
      </section>

      <HintsTransfer />
    </div>
  );
}

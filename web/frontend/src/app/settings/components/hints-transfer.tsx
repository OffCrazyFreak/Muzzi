"use client";

import { Download, Upload } from "lucide-react";
import { useRef } from "react";

import { Button } from "@/components/ui/button";
import { useImportHints } from "@/lib/api/settings/hooks";

/** Your answers, as the portable file they already are.
 *
 * Import merges rather than replaces. Replacing is how you lose every answer
 * given since the export, and hints.tsv is the one file nothing regenerates.
 */
export default function HintsTransfer() {
  const importHints = useImportHints();
  const file = useRef<HTMLInputElement>(null);

  return (
    <section>
      <h2 className="text-lg font-medium">Your answers</h2>
      <p className="text-muted-foreground mt-1 max-w-2xl text-sm">
        Every answer you have given, as one plain text file. Nothing regenerates
        it, so this is the backup.
      </p>
      <div className="mt-3 flex flex-wrap gap-2">
        <Button asChild variant="outline">
          <a href="/api/settings/hints/export" download>
            <Download aria-hidden /> Export hints.tsv
          </a>
        </Button>
        <Button
          variant="outline"
          onClick={() => file.current?.click()}
          disabled={importHints.isPending}
        >
          <Upload aria-hidden />
          {importHints.isPending ? "Merging…" : "Import and merge"}
        </Button>
        <input
          ref={file}
          type="file"
          accept=".tsv,text/tab-separated-values,text/plain"
          className="sr-only"
          onChange={(event) => {
            const chosen = event.target.files?.[0];
            if (chosen) importHints.mutate(chosen);
            event.target.value = "";
          }}
        />
      </div>
    </section>
  );
}

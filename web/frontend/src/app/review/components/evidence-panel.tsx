"use client";

import { ExternalLink } from "lucide-react";

import AgreementBar from "@/app/review/components/agreement-bar";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import { useEvidence } from "@/lib/api/review/hooks";
import type { ReviewRow } from "@/lib/api/types";

interface IEvidencePanelProps {
  row: ReviewRow;
}

/** What each source said, then where to go and look for yourself.
 *
 * Records before searches, which is the order `links.dossier()` already
 * returns: one is evidence and the other is a starting point.
 */
export default function EvidencePanel({ row }: IEvidencePanelProps) {
  const { data: evidence, isLoading } = useEvidence(row.path);
  const links = row.links ?? [];

  return (
    <>
      <section className="px-4 py-3">
        <h3 className="text-muted-foreground mb-1 text-xs font-medium tracking-wide uppercase">
          What each source said
        </h3>
        {isLoading ? (
          <Skeleton className="h-20 w-full" />
        ) : evidence && evidence.fields.length > 0 ? (
          <div className="divide-y">
            {evidence.fields.map((field) => (
              <AgreementBar key={field.field} field={field} />
            ))}
          </div>
        ) : (
          <p className="text-muted-foreground text-sm">
            No per-source record for this track yet. Run the pipeline once more
            to fill the evidence store.
          </p>
        )}
        {row.checked ? (
          <p className="text-muted-foreground mt-2 text-xs">{row.checked}</p>
        ) : null}
      </section>

      {links.length > 0 ? (
        <>
          <Separator />
          <section className="flex flex-wrap gap-1.5 px-4 py-3">
            {links.map(([label, url]) => (
              <a
                key={url}
                href={url}
                target="_blank"
                rel="noreferrer noopener"
                className="text-muted-foreground hover:text-foreground hover:border-foreground/30 inline-flex items-center gap-1 rounded border px-2 py-1 text-xs"
              >
                {label}
                <ExternalLink aria-hidden className="size-3" />
              </a>
            ))}
          </section>
        </>
      ) : null}
    </>
  );
}

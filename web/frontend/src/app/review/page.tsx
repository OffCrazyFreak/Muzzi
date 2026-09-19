import type { Metadata } from "next";

import { Suspense } from "react";

import ReviewClient from "@/app/review/components/review-client";
import { Skeleton } from "@/components/ui/skeleton";

export const metadata: Metadata = {
  title: "Review",
  description: "Answer the questions the pipeline could not settle by itself.",
  robots: { index: false },
};

export default function ReviewPage() {
  return (
    <main className="mx-auto w-full max-w-5xl px-4 py-6">
      <header className="mb-5">
        <h1 className="text-2xl font-semibold tracking-tight">Review</h1>
        <p className="text-muted-foreground mt-1 text-sm">
          Every row here is a question the pipeline refused to answer on its
          own. Your answers are written to{" "}
          <code className="font-mono text-xs">hints.tsv</code> and are
          permanent.
        </p>
      </header>
      {/* useSearchParams needs a boundary, because the queue and the track
          being in the URL is what lets the palette jump straight to one. */}
      <Suspense fallback={<Skeleton className="h-[70vh] w-full" />}>
        <ReviewClient />
      </Suspense>
    </main>
  );
}

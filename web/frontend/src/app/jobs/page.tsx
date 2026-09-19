import type { Metadata } from "next";

import JobsClient from "@/app/jobs/components/jobs-client";

export const metadata: Metadata = {
  title: "Runs",
  robots: { index: false },
};

export default function JobsPage() {
  return (
    <main className="mx-auto w-full max-w-3xl px-4 py-6">
      <header className="mb-4">
        <h1 className="text-2xl font-semibold tracking-tight">Runs</h1>
        <p className="text-muted-foreground mt-1 text-sm">
          Newest first. A run outlives the tab that started it, so this is the
          record rather than the notification you missed.
        </p>
      </header>
      <JobsClient />
    </main>
  );
}

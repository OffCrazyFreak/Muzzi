import type { Metadata } from "next";

import JobClient from "@/app/jobs/[id]/components/job-client";

export const metadata: Metadata = { title: "Run", robots: { index: false } };

export default async function JobPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return (
    <main className="mx-auto w-full max-w-3xl px-4 py-6">
      <h1 className="mb-4 text-2xl font-semibold tracking-tight">Run</h1>
      <JobClient jobId={id} />
    </main>
  );
}

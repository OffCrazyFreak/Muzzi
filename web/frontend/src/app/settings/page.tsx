import type { Metadata } from "next";

import SettingsClient from "@/app/settings/components/settings-client";

export const metadata: Metadata = {
  title: "Settings",
  robots: { index: false },
};

export default function SettingsPage() {
  return (
    <main className="mx-auto w-full max-w-3xl px-4 py-6">
      <h1 className="mb-4 text-2xl font-semibold tracking-tight">Settings</h1>
      <SettingsClient />
    </main>
  );
}

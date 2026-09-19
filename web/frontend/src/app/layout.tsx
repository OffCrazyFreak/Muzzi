import type { Metadata, Viewport } from "next";
import { IBM_Plex_Mono, IBM_Plex_Sans } from "next/font/google";
import type { ReactNode } from "react";

import AppNav from "@/components/custom/app-nav";
import Providers from "@/app/providers/providers";
import "@/app/globals.css";

// The Plex superfamily, because this is an instrument that reports
// measurements. The mono carries every number the pipeline measured (BPM,
// confidence, seconds, hertz) and its figures are tabular, so a column of
// scores can be compared at a glance instead of read.
const plexSans = IBM_Plex_Sans({
  subsets: ["latin", "latin-ext"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-plex-sans",
  display: "swap",
});

const plexMono = IBM_Plex_Mono({
  subsets: ["latin", "latin-ext"],
  weight: ["400", "500", "600"],
  variable: "--font-plex-mono",
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "Muzzi, correct metadata inside your music files",
    template: "Muzzi - %s",
  },
  description:
    "Muzzi identifies your music against ten catalogues, measures the audio " +
    "itself, and writes correct tags, artwork and lyrics inside the files. " +
    "It asks you when the sources disagree instead of guessing.",
  applicationName: "Muzzi",
  openGraph: {
    title: "Muzzi, correct metadata inside your music files",
    description:
      "Identify, measure and tag a messy music library. Local-first, open " +
      "source, and it asks instead of guessing.",
    type: "website",
  },
};

export const viewport: Viewport = {
  // Dark is the design, not a preference the browser gets to negotiate, so
  // this is one colour rather than a light and dark pair.
  themeColor: "#14171f",
  colorScheme: "dark",
};

interface IRootLayoutProps {
  children: ReactNode;
}

export default function RootLayout({ children }: Readonly<IRootLayoutProps>) {
  return (
    <html
      lang="en"
      className={`${plexSans.variable} ${plexMono.variable}`}
      // Tells the browser to render form controls, scrollbars and the
      // built-in audio element dark too. Without it the scrub bar on the
      // review card is a light widget sitting on a dark card.
      style={{ colorScheme: "dark" }}
    >
      <body className="min-h-dvh antialiased">
        <Providers>
          <AppNav />
          {children}
        </Providers>
      </body>
    </html>
  );
}

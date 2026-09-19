import { faqs } from "@/app/(root)/data/landing";

/** Structured data for the landing page.
 *
 * SoftwareApplication plus the FAQ, which are the two things search engines
 * render richly for a tool like this. Injected as a script tag because that is
 * the only form Google reads; the content is the same data the page renders,
 * so the two cannot drift. */
export default function LandingJsonLd() {
  const data = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "SoftwareApplication",
        name: "Muzzi",
        applicationCategory: "MultimediaApplication",
        operatingSystem: "Linux, macOS, Windows",
        license: "https://www.gnu.org/licenses/agpl-3.0.html",
        description:
          "Identifies music against ten catalogues, measures the audio, and writes correct tags, artwork and lyrics inside the files.",
        offers: { "@type": "Offer", price: "0", priceCurrency: "EUR" },
      },
      {
        "@type": "FAQPage",
        mainEntity: faqs.map((faq) => ({
          "@type": "Question",
          name: faq.question,
          acceptedAnswer: { "@type": "Answer", text: faq.answer },
        })),
      },
    ],
  };

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(data) }}
    />
  );
}

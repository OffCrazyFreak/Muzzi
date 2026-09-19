import DecideSection from "@/app/(root)/components/sections/decide-section";
import FaqSection from "@/app/(root)/components/sections/faq-section";
import FieldsSection from "@/app/(root)/components/sections/fields-section";
import HeroSection from "@/app/(root)/components/sections/hero-section";
import HowItWorksSection from "@/app/(root)/components/sections/how-it-works-section";
import SelfHostSection from "@/app/(root)/components/sections/self-host-section";
import SourcesSection from "@/app/(root)/components/sections/sources-section";
import LandingJsonLd from "@/app/(root)/components/json-ld";

/** Server component throughout. Nothing on this page is interactive except
 *  the FAQ accordion, so the whole thing renders on the server for search
 *  engines and ships almost no JavaScript. */
export default function Home() {
  return (
    <main className="mx-auto w-full max-w-5xl px-4">
      <LandingJsonLd />
      <div className="space-y-16 pb-20">
        <HeroSection />
        <HowItWorksSection />
        <DecideSection />
        <FieldsSection />
        <SourcesSection />
        <SelfHostSection />
        <FaqSection />
      </div>
    </main>
  );
}

import SectionHeading from "@/app/(root)/components/section-heading";

export default function SelfHostSection() {
  return (
    <section id="self-host">
      <SectionHeading
        eyebrow="run it yourself"
        title="Open source, and yours to host"
        body="AGPL-3.0. The code is published; the library it describes is not."
      />
      <pre className="bg-muted overflow-x-auto rounded-lg border p-4 font-mono text-sm">
        <code>{`git clone https://github.com/OffCrazyFreak/Muzzi
./web/run-dev.sh`}</code>
      </pre>
      <p className="text-muted-foreground mt-3 max-w-2xl text-sm">
        Fetching a track from a link is available when you run Muzzi yourself,
        and what you do with it is your own responsibility.
      </p>
      <a
        href="https://github.com/OffCrazyFreak/Muzzi"
        className="text-primary mt-3 inline-block text-sm underline underline-offset-4"
      >
        Source on GitHub
      </a>
    </section>
  );
}

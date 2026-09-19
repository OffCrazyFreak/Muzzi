interface ISectionHeadingProps {
  eyebrow: string;
  title: string;
  body?: string;
}

export default function SectionHeading({
  eyebrow,
  title,
  body,
}: ISectionHeadingProps) {
  return (
    <div className="mb-6 max-w-2xl">
      <p className="text-measured font-mono text-xs tracking-widest uppercase">
        {eyebrow}
      </p>
      <h2 className="mt-1.5 text-2xl font-semibold tracking-tight sm:text-3xl">
        {title}
      </h2>
      {body ? <p className="text-muted-foreground mt-2">{body}</p> : null}
    </div>
  );
}

interface IBackendDownProps {
  error: unknown;
}

/** Says what broke and what to type, rather than apologising. */
export default function BackendDown({ error }: IBackendDownProps) {
  return (
    <div className="border-dissent/40 bg-dissent-soft rounded-md border p-4">
      <p className="font-medium">The pipeline backend did not answer.</p>
      <p className="text-muted-foreground mt-1 text-sm">
        {error instanceof Error ? error.message : "Unknown error."} Start it
        with <code className="font-mono">web/run-dev.sh</code>.
      </p>
    </div>
  );
}

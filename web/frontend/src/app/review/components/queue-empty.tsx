/** An empty queue is a result, not a failure, so it says which it is. */
export default function QueueEmpty() {
  return (
    <div className="text-muted-foreground rounded-md border border-dashed p-8 text-center">
      <p className="text-foreground font-medium">Nothing waiting here.</p>
      <p className="mt-1 text-sm">
        This queue is empty. Pick another tab, or run the pipeline again.
      </p>
    </div>
  );
}

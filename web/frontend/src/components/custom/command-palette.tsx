"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

import {
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandShortcut,
} from "@/components/ui/command";
import { useReviewQueue } from "@/lib/api/review/hooks";

/** Everything, from anywhere, without a click.
 *
 * The queues are two clicks at worst through the nav, but a track is not: it
 * is a queue, then a scroll, then a row. This makes any track one keystroke
 * and a few letters, which matters most on the queue that has a hundred rows
 * in it and least on the one that has one.
 *
 * Rows are searched by filename and by proposed name, because you remember a
 * song by whichever of the two you last looked at.
 */
export default function CommandPalette() {
  const [open, setOpen] = useState(false);
  const router = useRouter();
  // Only fetched once the palette has been opened. The landing page should
  // not pull the whole review queue to render a hero.
  const { data } = useReviewQueue({ enabled: open });

  useEffect(() => {
    function handle(event: KeyboardEvent) {
      if (event.key === "k" && (event.metaKey || event.ctrlKey)) {
        event.preventDefault();
        setOpen((previous) => !previous);
      }
    }
    window.addEventListener("keydown", handle);
    return () => window.removeEventListener("keydown", handle);
  }, []);

  function go(href: string) {
    setOpen(false);
    router.push(href);
  }

  return (
    <CommandDialog
      open={open}
      onOpenChange={setOpen}
      title="Go to"
      description="Search tracks, queues and pages"
    >
      <CommandInput placeholder="Search a track, a queue, or a page…" />
      <CommandList>
        <CommandEmpty>Nothing matches that.</CommandEmpty>

        <CommandGroup heading="Pages">
          <CommandItem onSelect={() => go("/review")}>
            Review<CommandShortcut>queue</CommandShortcut>
          </CommandItem>
          <CommandItem onSelect={() => go("/jobs")}>
            Runs<CommandShortcut>history</CommandShortcut>
          </CommandItem>
          <CommandItem onSelect={() => go("/settings")}>
            Settings<CommandShortcut>keys, hints</CommandShortcut>
          </CommandItem>
        </CommandGroup>

        {data?.groups
          .filter((group) => group.count > 0)
          .map((group) => (
            <CommandGroup key={group.key} heading={group.label}>
              {group.rows.slice(0, 60).map((row) => (
                <CommandItem
                  key={row.file}
                  value={`${row.file} ${row.proposed_artist ?? ""} ${
                    row.proposed_title ?? ""
                  }`}
                  onSelect={() =>
                    go(
                      `/review?queue=${group.key}&file=${encodeURIComponent(
                        row.file,
                      )}`,
                    )
                  }
                >
                  <span className="truncate font-mono text-xs">{row.file}</span>
                  <CommandShortcut className="tnum">
                    {row.confidence.toFixed(2)}
                  </CommandShortcut>
                </CommandItem>
              ))}
            </CommandGroup>
          ))}
      </CommandList>
    </CommandDialog>
  );
}

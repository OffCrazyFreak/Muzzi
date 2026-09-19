"use client";

import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import type { OptionGroup } from "@/lib/api/types";
import { cn } from "@/lib/utils";

interface IToggleGroupFieldsetProps {
  group: OptionGroup;
  value: Record<string, boolean>;
  onChange: (value: Record<string, boolean>) => void;
}

// Groups whose switches change bytes or send data outward get the warning
// colour on their heading. Grouped by consequence, not by pipeline stage,
// because consequence is the only axis that matters while deciding.
const RISKY = new Set(["audio", "giveback"]);

export default function ToggleGroupFieldset({
  group,
  value,
  onChange,
}: IToggleGroupFieldsetProps) {
  return (
    <fieldset className="space-y-2">
      <legend
        className={cn(
          "text-xs font-medium tracking-wide uppercase",
          RISKY.has(group.key) ? "text-dissent" : "text-muted-foreground",
        )}
      >
        {group.label}
      </legend>
      <p className="text-muted-foreground text-xs">{group.note}</p>

      <div className="grid gap-2 sm:grid-cols-2">
        {group.toggles.map((toggle) => {
          const on = value[toggle.key] ?? toggle.default;
          return (
            <div
              key={toggle.key}
              className={cn(
                "flex items-start gap-2.5 rounded-md border p-2.5",
                !toggle.supported && "opacity-60",
              )}
            >
              <Switch
                id={toggle.key}
                checked={toggle.supported ? on : false}
                disabled={!toggle.supported}
                onCheckedChange={(next) =>
                  onChange({ ...value, [toggle.key]: next })
                }
              />
              <div className="min-w-0">
                <Label htmlFor={toggle.key} className="text-sm leading-tight">
                  {toggle.label}
                </Label>
                <p className="text-muted-foreground mt-0.5 text-xs">
                  {toggle.supported ? (
                    toggle.detail
                  ) : (
                    <>
                      <span className="text-dissent">Not wired up yet.</span>{" "}
                      {toggle.detail}
                    </>
                  )}
                </p>
              </div>
            </div>
          );
        })}
      </div>
    </fieldset>
  );
}

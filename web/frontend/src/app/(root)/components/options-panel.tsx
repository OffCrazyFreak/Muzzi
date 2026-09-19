"use client";

import ThresholdField from "@/app/(root)/components/threshold-field";
import ToggleGroupFieldset from "@/app/(root)/components/toggle-group-fieldset";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useJobOptions } from "@/lib/api/jobs/hooks";

interface IOptionsPanelProps {
  value: Record<string, boolean>;
  onChange: (value: Record<string, boolean>) => void;
  preset: string;
  onPreset: (preset: string) => void;
}

const PRESET_LABEL: Record<string, string> = {
  everything: "Everything (default)",
  "tags-only": "Tags only, no audio edits",
  fast: "Fast, skip the slow lookups",
};

/** The whole panel: a preset above, the switches inside an accordion below.
 *
 * Picking a preset sets the switches visibly rather than hiding them, so the
 * panel always shows what will actually happen rather than the name of a
 * shortcut.
 */
export default function OptionsPanel({
  value,
  onChange,
  preset,
  onPreset,
}: IOptionsPanelProps) {
  const { data } = useJobOptions();
  if (!data) return null;

  return (
    <div className="space-y-2">
      <Select value={preset} onValueChange={onPreset}>
        <SelectTrigger size="sm" className="w-full sm:w-72">
          <SelectValue placeholder="Choose a preset" />
        </SelectTrigger>
        <SelectContent>
          {data.presets.map((name) => (
            <SelectItem key={name} value={name}>
              {PRESET_LABEL[name] ?? name}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      <Accordion type="single" collapsible className="w-full">
        <AccordionItem value="advanced" className="border-none">
          <AccordionTrigger className="text-muted-foreground py-2 text-sm hover:no-underline">
            Advanced
          </AccordionTrigger>
          <AccordionContent className="space-y-5 pt-2">
            {data.groups.map((group) => (
              <ToggleGroupFieldset
                key={group.key}
                group={group}
                value={value}
                onChange={onChange}
              />
            ))}
            <ThresholdField />
          </AccordionContent>
        </AccordionItem>
      </Accordion>
    </div>
  );
}

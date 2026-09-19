import { confidenceTone, formatConfidence } from "@/app/review/utils/format";
import { Badge } from "@/components/ui/badge";
import type { ReviewRow } from "@/lib/api/types";
import { cn } from "@/lib/utils";

interface ICardHeaderProps {
  row: ReviewRow;
  position: number;
  total: number;
}

export default function CardHeader({ row, position, total }: ICardHeaderProps) {
  return (
    <header className="flex flex-wrap items-center justify-between gap-2 border-b px-4 py-2.5">
      <span className="tnum text-muted-foreground text-xs">
        {position} of {total}
      </span>
      <div className="flex items-center gap-2">
        {row.answered ? (
          <Badge variant="outline" className="border-agree/40 text-agree">
            answered {row.answered}
          </Badge>
        ) : null}
        <Badge variant="secondary">{row.tier}</Badge>
        <span
          className={cn(
            "tnum text-sm font-semibold",
            confidenceTone(row.confidence),
          )}
        >
          {formatConfidence(row.confidence)}
        </span>
      </div>
    </header>
  );
}

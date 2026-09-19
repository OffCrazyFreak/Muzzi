import SectionHeading from "@/app/(root)/components/section-heading";
import { fieldRows } from "@/app/(root)/data/landing";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

export default function FieldsSection() {
  return (
    <section id="fields">
      <SectionHeading
        eyebrow="what gets written"
        title="Every field, and what your player does with it"
        body="Tagged for the richest player and degraded for the poorest, so no feature depends on one app. Where a player cannot read something, a fallback everyone reads is written too."
      />
      <div className="overflow-x-auto rounded-lg border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Field</TableHead>
              <TableHead>Namida</TableHead>
              <TableHead>Samsung Music</TableHead>
              <TableHead>Generic Android</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {fieldRows.map((row) => (
              <TableRow key={row.field}>
                <TableCell className="font-medium">{row.field}</TableCell>
                <TableCell className="text-muted-foreground">
                  {row.namida}
                </TableCell>
                <TableCell className="text-muted-foreground">
                  {row.samsung}
                </TableCell>
                <TableCell className="text-muted-foreground">
                  {row.generic}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </section>
  );
}

"use client";

import ReviewCard from "@/app/review/components/review-card";
import type { IQuickAnswer } from "@/app/review/utils/quick-answers";
import {
  Drawer,
  DrawerContent,
  DrawerDescription,
  DrawerTitle,
} from "@/components/ui/drawer";
import type { ReviewRow } from "@/lib/api/types";

interface IReviewDetailProps {
  row: ReviewRow;
  groupKey: string;
  position: number;
  total: number;
  saving: boolean;
  quick: IQuickAnswer[];
  onAnswer: (hint: string) => void;
  onClose: () => void;
  /** True once a track has been picked, which is what opens the drawer on a
   *  phone. On a wide screen the card is simply always there. */
  open: boolean;
}

/** The card, beside the list on a wide screen and over it on a narrow one.
 *
 * Stacking the two on a phone would mean scrolling past a hundred rows to
 * reach the track you just tapped, so below `lg` the list stays put and the
 * card comes up as a sheet you dismiss. Same component either way: the card
 * does not know which it is in.
 */
export default function ReviewDetail(props: IReviewDetailProps) {
  const { open, onClose, ...card } = props;

  return (
    <>
      <div className="hidden min-w-0 lg:block">
        <ReviewCard {...card} />
      </div>

      <Drawer
        open={open}
        onOpenChange={(next) => !next && onClose()}
        // Only ever the mobile presentation. Rendering it on a wide screen too
        // would mount the waveform twice and decode the file twice with it.
        shouldScaleBackground={false}
      >
        <DrawerContent className="max-h-[92dvh] lg:hidden">
          <DrawerTitle className="sr-only">{card.row.file}</DrawerTitle>
          <DrawerDescription className="sr-only">
            Answer this track, or swipe down to go back to the queue.
          </DrawerDescription>
          <div className="overflow-y-auto p-2">
            <ReviewCard {...card} />
          </div>
        </DrawerContent>
      </Drawer>
    </>
  );
}

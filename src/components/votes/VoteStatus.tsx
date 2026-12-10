"use client";

import { useSyncExternalStore } from "react";
import { subscribeVoteLoadStatus, voteLoadFailed } from "@/lib/votes/client";

/** One page-level notice when vote counts fail to load, instead of an alert on every story. */
export function VoteStatus() {
  const failed = useSyncExternalStore(subscribeVoteLoadStatus, voteLoadFailed, () => false);
  return (
    // The polite live region stays mounted so the notice is announced; it takes the status role only once filled.
    <p role={failed ? "status" : undefined} aria-live="polite" className="text-sm text-muted-foreground empty:sr-only">
      {failed ? "Upvotes are unavailable right now. Points shown are from Hacker News." : null}
    </p>
  );
}

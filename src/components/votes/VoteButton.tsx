"use client";

import { useEffect, useState, useTransition } from "react";
import { TrendingUpIcon } from "lucide-react";
import { signInWithGitHub } from "@/app/auth/actions";
import { upvote } from "@/lib/votes/actions";
import { loadVote } from "@/lib/votes/client";
import { cn } from "@/lib/utils";

const pointsLabel = (points: number) => `${points} ${points === 1 ? "point" : "points"}`;

export function VoteButton({ storyId, points, signedIn = true, next = "/" }: { storyId: string; points: number | null; signedIn?: boolean; next?: string }) {
  const [vote, setVote] = useState({ count: 0, voted: false });
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState<string>();
  const [pending, startTransition] = useTransition();
  useEffect(() => {
    let active = true;
    // A failed read is reported once for the whole page by VoteStatus; the card keeps showing HN points.
    loadVote(storyId).then((result) => { if (active) { setVote(result); setLoaded(true); } }).catch(() => {});
    return () => { active = false; };
  }, [storyId]);
  const total = (points ?? 0) + vote.count;
  const content = <>
    <TrendingUpIcon aria-hidden="true" className="h-3.5 w-3.5" />
    <span className="font-medium tabular-nums">{total}</span>
  </>;
  if (!signedIn) {
    // Signed-out visitors get a sign-in prompt, not a vote that would only fail.
    return (
      <form action={signInWithGitHub}>
        <input type="hidden" name="next" value={next} />
        <button type="submit" aria-label={`Sign in to upvote, ${pointsLabel(total)}`} title="Sign in to upvote"
          className="inline-flex min-h-11 min-w-11 items-center gap-1.5 rounded text-muted-foreground underline-offset-4 hover:underline focus-visible:ring-2 focus-visible:ring-hn">
          {content}
        </button>
      </form>
    );
  }
  return (
    <div>
      <button type="button" aria-label={`${vote.voted ? "Upvoted" : "Upvote"}, ${pointsLabel(total)}`} aria-pressed={vote.voted}
        disabled={!loaded || pending || vote.voted}
        className={cn("vote-motion inline-flex min-h-11 min-w-11 items-center gap-1.5 rounded focus-visible:ring-2 focus-visible:ring-hn", vote.voted ? "text-hn" : "text-slate-400 hover:text-hn")}
        onClick={() => {
          setError(undefined);
          startTransition(async () => {
            try {
              const result = await upvote(storyId);
              if (result.error) setError(result.error);
              else setVote({ count: vote.count + 1, voted: true });
            } catch { setError("Could not upvote. Please try again."); }
          });
        }}>
        {content}
      </button>
      {error && <span role="alert" className="text-xs text-red-300">{error}</span>}
    </div>
  );
}

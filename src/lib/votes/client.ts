import type { VoteState } from "./actions";

type Pending = { resolve: (vote: VoteState) => void; reject: (error: Error) => void };
let queue: Map<string, Pending[]> | undefined;
let loadFailed = false;
const listeners = new Set<() => void>();

function setLoadFailed(failed: boolean) {
  if (failed === loadFailed) return;
  loadFailed = failed;
  listeners.forEach((listener) => listener());
}

/** Whether the latest vote read failed, so the page can say so once instead of on every card. */
export function voteLoadFailed(): boolean {
  return loadFailed;
}

export function subscribeVoteLoadStatus(listener: () => void): () => void {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
}

/** Coalesces every card's request from the same render into one GET, avoiding an N+1 per story list. */
export function loadVote(storyId: string): Promise<VoteState> {
  return new Promise((resolve, reject) => {
    if (!queue) {
      const batch = new Map<string, Pending[]>();
      queue = batch; queueMicrotask(() => { queue = undefined; void flush(batch); });
    }
    queue.set(storyId, [...(queue.get(storyId) ?? []), { resolve, reject }]);
  });
}

async function flush(batch: Map<string, Pending[]>) {
  try {
    const response = await fetch(`/api/votes?ids=${[...batch.keys()].map(encodeURIComponent).join(",")}`, { cache: "no-store" });
    // Any failure lands in the catch below, which gives every waiting card the same error.
    if (!response.ok) throw new Error();
    const votes: Record<string, VoteState> = await response.json();
    setLoadFailed(false);
    batch.forEach((pending, id) => pending.forEach((p) => p.resolve(votes[id])));
  } catch {
    setLoadFailed(true);
    batch.forEach((pending) => pending.forEach((p) => p.reject(new Error("Could not load votes"))));
  }
}

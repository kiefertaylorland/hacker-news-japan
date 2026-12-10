import { beforeEach, describe, expect, it, vi } from "vitest";
import { loadVote, subscribeVoteLoadStatus, voteLoadFailed } from "@/lib/votes/client";
vi.unmock("@/lib/votes/client");
const fetchMock = vi.fn();
beforeEach(() => { fetchMock.mockReset(); vi.stubGlobal("fetch", fetchMock); });
describe("vote reads", () => {
  it("coalesces reads from the same render into one uncached GET", async () => {
    fetchMock.mockResolvedValue({ ok: true, json: async () => ({ "123": { count: 2, voted: true }, "456": { count: 0, voted: false } }) });
    expect(await Promise.all([loadVote("123"), loadVote("456"), loadVote("123")])).toEqual([{ count: 2, voted: true }, { count: 0, voted: false }, { count: 2, voted: true }]);
    expect(fetchMock).toHaveBeenCalledTimes(1); expect(fetchMock).toHaveBeenCalledWith("/api/votes?ids=123,456", { cache: "no-store" });
  });
  it("starts a new batch for reads after the previous one was sent", async () => {
    fetchMock.mockResolvedValue({ ok: true, json: async () => ({ "123": { count: 1, voted: false } }) });
    await loadVote("123"); await loadVote("123"); expect(fetchMock).toHaveBeenCalledTimes(2);
  });
  it("starts with no failed read", async () => {
    vi.resetModules();
    const fresh = await import("@/lib/votes/client");
    expect(fresh.voteLoadFailed()).toBe(false);
  });
  it("reports HTTP errors to every waiting card", async () => {
    // A 503 still carries a JSON body; the status, not the body, must decide.
    fetchMock.mockResolvedValue({ ok: false, json: async () => ({ "123": { count: 9, voted: true }, "456": { count: 9, voted: true } }) });
    const results = await Promise.allSettled([loadVote("123"), loadVote("456")]);
    expect(results.map((r) => r.status === "rejected" && (r.reason as Error).message)).toEqual(["Could not load votes", "Could not load votes"]);
  });
  it("reports network errors", async () => { fetchMock.mockRejectedValue(new TypeError("offline")); await expect(loadVote("123")).rejects.toThrow("Could not load votes"); });
  it("flags a failed read for the page once and notifies only on change", async () => {
    // Start from a successful read: the status is module state shared with the tests above.
    fetchMock.mockResolvedValue({ ok: true, json: async () => ({ "1": { count: 0, voted: false } }) }); await loadVote("1");
    const listener = vi.fn(); const unsubscribe = subscribeVoteLoadStatus(listener);
    fetchMock.mockResolvedValue({ ok: false });
    await Promise.allSettled([loadVote("1"), loadVote("2")]); await Promise.allSettled([loadVote("3")]);
    expect(voteLoadFailed()).toBe(true); expect(listener).toHaveBeenCalledTimes(1);
    fetchMock.mockResolvedValue({ ok: true, json: async () => ({ "1": { count: 0, voted: false } }) });
    await loadVote("1");
    expect(voteLoadFailed()).toBe(false); expect(listener).toHaveBeenCalledTimes(2);
    unsubscribe(); fetchMock.mockResolvedValue({ ok: false }); await Promise.allSettled([loadVote("1")]);
    expect(listener).toHaveBeenCalledTimes(2);
  });
});

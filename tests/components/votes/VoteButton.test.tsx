import { act, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { VoteButton } from "@/components/votes/VoteButton";
import { upvote } from "@/lib/votes/actions";
import { loadVote } from "@/lib/votes/client";
vi.mock("@/lib/votes/actions", () => ({ upvote: vi.fn() }));
vi.mock("@/lib/votes/client", () => ({ loadVote: vi.fn() }));
vi.mock("@/app/auth/actions", () => import("../../helpers/mockNext").then((m) => m.authActionsMock()));

describe("vote button", () => {
  it("loads persisted votes and displays a selected icon after reload", async () => {
    vi.mocked(loadVote).mockResolvedValue({ count: 3, voted: true }); render(<VoteButton storyId="123" points={10} />);
    const button = await screen.findByRole("button", { name: "Upvoted, 13 points" }); expect(button).toHaveAttribute("aria-pressed", "true"); expect(button).toHaveClass("text-hn"); expect(button).toHaveTextContent("13"); expect(button).toBeDisabled();
  });
  it("increments once after saving and prevents repeated voting", async () => {
    vi.mocked(loadVote).mockResolvedValue({ count: 2, voted: false }); vi.mocked(upvote).mockResolvedValue({}); const user = userEvent.setup(); render(<VoteButton storyId="123" points={10} />);
    const button = await screen.findByRole("button", { name: "Upvote, 12 points" }); await waitFor(() => expect(button).toBeEnabled()); expect(button).toHaveTextContent("12"); await user.click(button);
    await screen.findByRole("button", { name: "Upvoted, 13 points" }); expect(button).toHaveTextContent("13"); await user.click(button); expect(upvote).toHaveBeenCalledTimes(1); expect(upvote).toHaveBeenCalledWith("123");
  });
  it("handles null points, authorization errors and retryable failures without incrementing", async () => {
    vi.mocked(loadVote).mockResolvedValue({ count: 0, voted: false }); vi.mocked(upvote).mockResolvedValueOnce({ error: "Sign in to upvote." }).mockRejectedValueOnce(new Error("offline"));
    const user = userEvent.setup(); render(<VoteButton storyId="123" points={null} />); const button = screen.getByRole("button", { name: "Upvote, 0 points" }); await waitFor(() => expect(button).toBeEnabled());
    await user.click(button); expect(await screen.findByRole("alert")).toHaveTextContent("Sign in to upvote."); expect(button).toHaveTextContent("0"); expect(button).toHaveAttribute("aria-pressed", "false");
    await user.click(button); await waitFor(() => expect(screen.getByRole("alert")).toHaveTextContent("Could not upvote. Please try again."));
  });
  it("keeps voting disabled and shows HN points, without a per-card alert, if the persisted state fails to load", async () => {
    // The failure is announced once per page by VoteStatus (tests/components/votes/VoteStatus.test.tsx).
    vi.mocked(loadVote).mockRejectedValue(new Error("offline")); render(<VoteButton storyId="123" points={1} />);
    await waitFor(() => expect(loadVote).toHaveBeenCalledWith("123"));
    const button = screen.getByRole("button", { name: "Upvote, 1 point" }); expect(button).toBeDisabled(); expect(button).toHaveTextContent("1");
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });
  it("offers signed-out visitors a sign-in prompt instead of a vote", async () => {
    vi.mocked(loadVote).mockResolvedValue({ count: 2, voted: false });
    render(<VoteButton storyId="123" points={10} signedIn={false} next="/saved" />);
    const button = await screen.findByRole("button", { name: "Sign in to upvote, 12 points" });
    expect(button).toHaveAttribute("type", "submit"); expect(button).toHaveAttribute("title", "Sign in to upvote");
    expect(button.closest("form")?.querySelector('input[name="next"]')).toHaveValue("/saved");
    expect(screen.queryByRole("button", { name: /^Upvote/ })).not.toBeInTheDocument(); expect(upvote).not.toHaveBeenCalled();
  });
  it("returns signed-out visitors to the home page after sign-in by default", async () => {
    vi.mocked(loadVote).mockResolvedValue({ count: 0, voted: false });
    render(<VoteButton storyId="123" points={1} signedIn={false} />);
    const button = await screen.findByRole("button", { name: "Sign in to upvote, 1 point" });
    expect(button.closest("form")?.querySelector('input[name="next"]')).toHaveValue("/");
  });
  it("ignores stale responses after unmount", async () => {
    let resolve!: (value: { count: number; voted: boolean }) => void; vi.mocked(loadVote).mockReturnValue(new Promise((r) => { resolve = r; })); const { unmount } = render(<VoteButton storyId="123" points={1} />); unmount(); await act(async () => { resolve({ count: 5, voted: true }); }); expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });
  it("ignores rejected responses after unmount", async () => {
    let reject!: (error: Error) => void; vi.mocked(loadVote).mockReturnValue(new Promise((_r, r) => { reject = r; })); const { unmount } = render(<VoteButton storyId="123" points={1} />); unmount(); await act(async () => { reject(new Error("offline")); }); expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });
  it.each(["resolve", "reject"] as const)("ignores a stale %s after switching stories", async (outcome) => {
    let resolve!: (value: { count: number; voted: boolean }) => void;
    let reject!: (error: Error) => void;
    vi.mocked(loadVote)
      .mockReturnValueOnce(new Promise((res, rej) => { resolve = res; reject = rej; }))
      .mockResolvedValueOnce({ count: 2, voted: false });
    const { rerender } = render(<VoteButton storyId="123" points={10} />);
    expect(screen.getByRole("button")).toBeDisabled();

    rerender(<VoteButton storyId="456" points={20} />);
    await waitFor(() => expect(screen.getByRole("button")).toBeEnabled());
    expect(loadVote).toHaveBeenLastCalledWith("456");
    expect(screen.getByRole("button", { name: "Upvote, 22 points" })).toHaveTextContent("22");

    await act(async () => {
      if (outcome === "resolve") resolve({ count: 99, voted: true });
      else reject(new Error("old request failed"));
    });
    const button = screen.getByRole("button", { name: "Upvote, 22 points" });
    expect(button).toHaveTextContent("22");
    expect(button).toBeEnabled();
    expect(button).toHaveAttribute("aria-pressed", "false");
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });
  it("preserves motion, keyboard focus and unselected vote styling", async () => {
    vi.mocked(loadVote).mockResolvedValue({ count: 0, voted: false });
    render(<VoteButton storyId="123" points={10} />);
    const button = screen.getByRole("button", { name: "Upvote, 10 points" });
    await waitFor(() => expect(button).toBeEnabled());
    expect(button).toHaveClass("vote-motion", "focus-visible:ring-2", "focus-visible:ring-hn", "text-slate-400", "hover:text-hn");
    expect(button).not.toHaveClass("text-hn");
  });
  it("clears a previous error while a retry is pending", async () => {
    vi.mocked(loadVote).mockResolvedValue({ count: 0, voted: false });
    vi.mocked(upvote).mockResolvedValueOnce({ error: "Try again" });
    const user = userEvent.setup(); render(<VoteButton storyId="123" points={1} />);
    const button = screen.getByRole("button"); await waitFor(() => expect(button).toBeEnabled()); await user.click(button);
    expect(await screen.findByRole("alert")).toHaveTextContent("Try again");
    let resolve!: (value: { error?: string }) => void;
    vi.mocked(upvote).mockReturnValueOnce(new Promise((r) => { resolve = r; })); await user.click(button);
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    await act(async () => { resolve({}); }); expect(button).toHaveAttribute("aria-pressed", "true");
  });
  it("disables repeated submission while a vote is being persisted", async () => {
    vi.mocked(loadVote).mockResolvedValue({ count: 0, voted: false }); let resolve!: (value: { error?: string }) => void; vi.mocked(upvote).mockReturnValue(new Promise((r) => { resolve = r; })); const user = userEvent.setup(); render(<VoteButton storyId="123" points={1} />); const button = screen.getByRole("button"); await waitFor(() => expect(button).toBeEnabled()); await user.click(button); expect(button).toBeDisabled(); await act(async () => { resolve({}); }); expect(button).toHaveAttribute("aria-pressed", "true");
  });
});

import { act, render, screen } from "@testing-library/react";
import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { VoteButton } from "@/components/votes/VoteButton";
import { VoteStatus } from "@/components/votes/VoteStatus";
import { loadVote } from "@/lib/votes/client";
vi.unmock("@/lib/votes/client");
vi.mock("@/app/auth/actions", () => import("../../helpers/mockNext").then((m) => m.authActionsMock()));

const fetchMock = vi.fn();
beforeEach(() => { fetchMock.mockReset(); vi.stubGlobal("fetch", fetchMock); });

const settle = () => act(async () => { await new Promise((resolve) => setTimeout(resolve, 0)); });

describe("vote status", () => {
  it("reports one failed /api/votes read once for the page, not on every story", async () => {
    fetchMock.mockResolvedValue({ ok: false });
    render(<><VoteStatus />{["1", "2", "3"].map((id) => <VoteButton key={id} storyId={id} points={5} />)}</>);
    await settle();
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(screen.getByRole("status")).toHaveTextContent("Upvotes are unavailable right now. Points shown are from Hacker News.");
    expect(screen.getAllByRole("status")).toHaveLength(1);
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    expect(screen.getAllByRole("button", { name: "Upvote, 5 points" })).toHaveLength(3);
  });

  it("keeps an empty polite live region, and clears the notice after a later read succeeds", async () => {
    fetchMock.mockResolvedValueOnce({ ok: false });
    const { container, rerender } = render(<><VoteStatus /><VoteButton storyId="1" points={5} /></>);
    await settle();
    expect(screen.getByRole("status")).not.toBeEmptyDOMElement();

    fetchMock.mockResolvedValueOnce({ ok: true, json: async () => ({ "2": { count: 1, voted: false } }) });
    rerender(<><VoteStatus /><VoteButton storyId="2" points={5} /></>);
    await settle();
    expect(screen.queryByRole("status")).not.toBeInTheDocument();
    expect(container.querySelector('[aria-live="polite"]')).toBeEmptyDOMElement();
    expect(screen.getByRole("button", { name: "Upvote, 6 points" })).toBeEnabled();
  });

  it("never renders the notice in server HTML, even after a failure in this process", async () => {
    fetchMock.mockResolvedValue({ ok: false });
    await loadVote("9").catch(() => {});
    render(<VoteStatus />);
    expect(screen.getByRole("status")).toHaveTextContent("Upvotes are unavailable");
    expect(renderToStaticMarkup(<VoteStatus />)).toBe('<p aria-live="polite" class="text-sm text-muted-foreground empty:sr-only"></p>');
  });
});

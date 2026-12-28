import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { ClearFilters } from "@/components/search/ClearFilters";
import { mockSearchState } from "../../helpers/mockSearchState";

describe("ClearFilters", () => {
  it("offers nothing to clear for default parameters", () => {
    render(<ClearFilters {...mockSearchState()} />);
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.getByRole("group", { name: "Clear filters" })).toHaveAttribute("tabindex", "-1");
  });
  it.each([
    [{ query: "tokyo" }], [{ storyType: "job" }], [{ dateRange: "week" }], [{ sortBy: "points" }],
  ] as const)("clears %o and keeps a focus destination", async (params) => {
    const state = mockSearchState(params);
    render(<ClearFilters {...state} />);
    await userEvent.setup().click(screen.getByRole("button", { name: "Clear filters" }));
    expect(state.reset).toHaveBeenCalledOnce();
    expect(screen.getByRole("group", { name: "Clear filters" })).toHaveFocus();
  });
});

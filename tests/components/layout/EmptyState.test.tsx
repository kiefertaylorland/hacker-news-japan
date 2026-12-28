import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { EmptyState } from "@/components/layout/EmptyState";

describe("EmptyState", () => {
  it("shows the title, description and action with a custom className", () => {
    const { container } = render(<EmptyState title="Nothing here" description="Try again later." className="extra-class"><button>Retry</button></EmptyState>);
    expect(container.querySelector('[data-slot="empty"]')).toHaveClass("extra-class");
    expect(screen.getByText("Nothing here")).toBeInTheDocument();
    expect(screen.getByText("Try again later.")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Retry" })).toBeInTheDocument();
    expect(container.querySelector("svg")).toBeNull();
  });
});

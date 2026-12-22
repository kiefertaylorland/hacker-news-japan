import { render, screen, within } from "@testing-library/react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { PageShell } from "@/components/layout/PageShell";

describe("PageShell navigation", () => {
  it.each([
    ["/", "Search"],
    ["/saved", "Saved"],
    ["/profile", "Profile"],
  ])("identifies only the current page at %s", (activePage, label) => {
    render(<PageShell activePage={activePage}>Page content</PageShell>);
    const navigation = screen.getByRole("navigation", { name: "Main navigation" });
    expect(within(navigation).getByRole("link", { current: "page" })).toHaveAccessibleName(label);
    expect(navigation.querySelectorAll('[aria-current="page"]')).toHaveLength(1);
  });

  it("leaves navigation unselected on discussion pages", () => {
    render(<PageShell>Discussion</PageShell>);
    expect(screen.queryByRole("link", { current: "page" })).not.toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Skip to content" })).toHaveAttribute("href", "#main-content");
    expect(screen.getByRole("main")).toHaveAttribute("id", "main-content");
  });

  it("offers all sites in the footer, identifies Japan News and keeps skip navigation first", () => {
    render(<PageShell>Page content</PageShell>);
    const navigation = screen.getByRole("navigation", { name: "Kiefer Land sites" });
    expect(screen.getByRole("contentinfo")).toContainElement(navigation);
    expect(within(navigation).getAllByRole("link")).toHaveLength(7);
    expect(within(navigation).getByRole("link", { current: true })).toHaveAccessibleName("Japan News");
    expect(screen.getAllByRole("link")[0]).toHaveAccessibleName("Skip to content");
  });

  it("renders no FX control or empty settings menu before or after hydration", () => {
    expect(renderToStaticMarkup(<PageShell>Page content</PageShell>)).not.toContain("data-eva-fx-control");
    render(<PageShell>Page content</PageShell>);
    expect(document.querySelector("[data-eva-fx-control], .kl-controls-menu")).toBeNull();
    expect(screen.queryByText("Settings")).toBeNull();
  });

  it("marks the Japanese logo text as Japanese and keeps it on one line", () => {
    render(<PageShell>Page content</PageShell>);
    const logo = screen.getByText("日本");
    expect(logo).toHaveAttribute("lang", "ja");
    expect(logo).toHaveClass("whitespace-nowrap", "shrink-0");
  });
});

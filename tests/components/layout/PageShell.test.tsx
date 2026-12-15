import { render, screen, within } from "@testing-library/react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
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

  it("renders labeled Evangelion controls beside the main navigation before hydration", () => {
    // The controls are rendered by React on both the server and client.
    expect(renderToStaticMarkup(<PageShell>Page content</PageShell>)).toContain("data-eva-fx-control");
    const onReady = vi.fn();
    document.addEventListener("evangelion:controls-ready", onReady, { once: true });
    render(<PageShell>Page content</PageShell>);
    expect(onReady).toHaveBeenCalledOnce();
    const navigation = screen.getByRole("navigation", { name: "Main navigation" });
    const menu = navigation.nextElementSibling as HTMLDetailsElement;
    expect(menu.tagName).toBe("DETAILS");
    expect(within(menu).queryByRole("combobox", { name: "Theme", hidden: true })).toBeNull();
    expect(menu.querySelector("[data-eva-fx-control]")).toBeChecked();
    expect(within(menu).getByText("Settings")).toBeInTheDocument();
  });

  it("opens the controls on wide screens and keeps them in a disclosure on narrow ones", () => {
    const media = Object.assign(new EventTarget(), { matches: false });
    const add = vi.spyOn(media, "addEventListener");
    const remove = vi.spyOn(media, "removeEventListener");
    vi.spyOn(window, "matchMedia").mockReturnValue(media as unknown as MediaQueryList);
    const { unmount } = render(<PageShell>Page content</PageShell>);
    const menu = document.querySelector("details.kl-controls-menu") as HTMLDetailsElement;
    expect(window.matchMedia).toHaveBeenCalledWith("(min-width: 640px)");
    expect(menu.open).toBe(false);
    media.matches = true;
    expect(add).toHaveBeenCalledWith("change", expect.any(Function));
    media.dispatchEvent(new Event("change"));
    expect(menu.open).toBe(true);
    unmount();
    expect(remove).toHaveBeenCalledWith("change", add.mock.calls[0][1]);
    media.matches = false;
    media.dispatchEvent(new Event("change"));
    expect(menu.open).toBe(true);
    expect(document.querySelector("[data-eva-fx-control]")).toBeNull();
  });

  it("marks the Japanese logo text as Japanese and keeps it on one line", () => {
    render(<PageShell>Page content</PageShell>);
    const logo = screen.getByText("日本");
    expect(logo).toHaveAttribute("lang", "ja");
    expect(logo).toHaveClass("whitespace-nowrap", "shrink-0");
  });
});

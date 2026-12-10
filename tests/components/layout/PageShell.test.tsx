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

  it("offers all sites, identifies Japan News and keeps skip navigation first", () => {
    render(<PageShell>Page content</PageShell>);
    const navigation = screen.getByRole("navigation", { name: "Kiefer Land sites" });
    expect(within(navigation).getAllByRole("link")).toHaveLength(7);
    expect(within(navigation).getByRole("link", { current: true })).toHaveAccessibleName("Japan News");
    expect(screen.getAllByRole("link")[0]).toHaveAccessibleName("Skip to content");
  });

  it("adds the Materia controls mount beside the main navigation only after hydration", () => {
    // Server HTML has no mount, so materia-controls.js can never insert nodes React then hydrates.
    expect(renderToStaticMarkup(<PageShell>Page content</PageShell>)).not.toContain("data-kl-controls");
    render(<PageShell>Page content</PageShell>);
    const navigation = screen.getByRole("navigation", { name: "Main navigation" });
    const menu = navigation.nextElementSibling as HTMLDetailsElement;
    expect(menu.tagName).toBe("DETAILS");
    const mount = menu.querySelector("[data-kl-controls]");
    expect(mount).toBeEmptyDOMElement();
    // materia-controls.js matches on the bare attribute, as in its README.
    expect(mount).toHaveAttribute("data-kl-controls", "");
    expect(within(menu).getByText("Settings")).toBeInTheDocument();
  });

  it("opens the controls on wide screens and keeps them in a disclosure on narrow ones", () => {
    const listeners: (() => void)[] = [];
    const media = { matches: false, addEventListener: vi.fn((_: string, l: () => void) => listeners.push(l)), removeEventListener: vi.fn() };
    vi.spyOn(window, "matchMedia").mockReturnValue(media as unknown as MediaQueryList);
    const { unmount } = render(<PageShell>Page content</PageShell>);
    const menu = document.querySelector("details.kl-controls-menu") as HTMLDetailsElement;
    expect(window.matchMedia).toHaveBeenCalledWith("(min-width: 640px)");
    expect(menu.open).toBe(false);
    expect(media.addEventListener).toHaveBeenCalledWith("change", listeners[0]);
    media.matches = true;
    listeners.forEach((listener) => listener());
    expect(menu.open).toBe(true);
    unmount();
    expect(media.removeEventListener).toHaveBeenCalledWith("change", listeners[0]);
    expect(document.querySelector("[data-kl-controls]")).toBeNull();
  });

  it("opens the controls straight away when the page loads on a wide screen", () => {
    const media = { matches: true, addEventListener: vi.fn(), removeEventListener: vi.fn() };
    vi.spyOn(window, "matchMedia").mockReturnValue(media as unknown as MediaQueryList);
    render(<PageShell>Page content</PageShell>);
    expect((document.querySelector("details.kl-controls-menu") as HTMLDetailsElement).open).toBe(true);
  });

  it("marks the Japanese logo text as Japanese and keeps it on one line", () => {
    render(<PageShell>Page content</PageShell>);
    const logo = screen.getByText("日本");
    expect(logo).toHaveAttribute("lang", "ja");
    expect(logo).toHaveClass("whitespace-nowrap", "shrink-0");
  });
});

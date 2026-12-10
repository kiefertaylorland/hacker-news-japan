"use client";

import { useEffect, useRef } from "react";
import { SlidersHorizontalIcon } from "lucide-react";

const WIDE_SCREEN = "(min-width: 640px)";

/**
 * Holds the SFX, Music and window-colour controls that materia-controls.js draws into [data-kl-controls].
 * The mount is created after hydration, so the script never adds nodes inside markup React hydrates.
 * Wide screens show the controls inline; narrow screens keep them behind a disclosure.
 */
export function MateriaControls() {
  const menuRef = useRef<HTMLDetailsElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // Refs are always set by the time an effect runs.
    const menu = menuRef.current as HTMLDetailsElement;
    const panel = panelRef.current as HTMLDivElement;
    const mount = document.createElement("div");
    mount.dataset.klControls = "";
    panel.append(mount);
    const wide = window.matchMedia(WIDE_SCREEN);
    const sync = () => { menu.open = wide.matches; };
    sync();
    wide.addEventListener("change", sync);
    // Unmounting removes the panel, and the mount with it.
    return () => wide.removeEventListener("change", sync);
  }, []);

  return (
    <details ref={menuRef} className="kl-controls-menu">
      <summary>
        <SlidersHorizontalIcon aria-hidden="true" className="size-4" />
        <span>Settings</span>
      </summary>
      <div ref={panelRef} className="kl-controls-menu__panel" />
    </details>
  );
}

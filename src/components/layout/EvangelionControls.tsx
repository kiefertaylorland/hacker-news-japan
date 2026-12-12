"use client";

import { useEffect, useRef } from "react";
import { SlidersHorizontalIcon } from "lucide-react";

export function EvangelionControls() {
  const menuRef = useRef<HTMLDetailsElement>(null);

  useEffect(() => {
    // The disclosure ref is attached before the effect runs.
    const menu = menuRef.current as HTMLDetailsElement;
    const wide = window.matchMedia("(min-width: 640px)");
    const sync = () => { menu.open = wide.matches; };
    sync();
    wide.addEventListener("change", sync);
    document.dispatchEvent(new Event("evangelion:controls-ready"));
    return () => wide.removeEventListener("change", sync);
  }, []);

  return (
    <details ref={menuRef} className="kl-controls-menu">
      <summary><SlidersHorizontalIcon aria-hidden="true" className="size-4" /> Settings</summary>
      <div className="eva-preferences kl-controls-menu__panel" role="group" aria-label="Appearance settings">
        <label>
          Theme
          <select data-eva-theme-control="" defaultValue="original">
            <option value="original">Original</option>
            <option value="modern">Modern</option>
            <option value="mono">Mono</option>
          </select>
        </label>
        <label><input data-eva-fx-control="" type="checkbox" defaultChecked /> FX</label>
      </div>
    </details>
  );
}

"use client";

import { SlidersHorizontalIcon } from "lucide-react";

// React 19 runs this cleanup when the disclosure leaves the page.
function attachControls(menu: HTMLDetailsElement) {
  const wide = window.matchMedia("(min-width: 640px)");
  const sync = () => { menu.open = wide.matches; };
  sync();
  wide.addEventListener("change", sync);
  document.dispatchEvent(new Event("evangelion:controls-ready"));
  return () => wide.removeEventListener("change", sync);
}

export function EvangelionControls() {
  return (
    <details ref={attachControls} className="kl-controls-menu">
      <summary><SlidersHorizontalIcon aria-hidden="true" className="size-4" /> Settings</summary>
      <div className="eva-preferences kl-controls-menu__panel" role="group" aria-label="Appearance settings">
        <label><input data-eva-fx-control="" type="checkbox" defaultChecked /> FX</label>
      </div>
    </details>
  );
}

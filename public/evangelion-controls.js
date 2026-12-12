(() => {
  const root = document.documentElement;
  const key = "kl-evangelion";
  const themes = new Set(["original", "modern", "mono"]);
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  let preference = readPreference();

  function readPreference(value) {
    try {
      const saved = JSON.parse(value === undefined ? localStorage.getItem(key) : value);
      return {
        theme: themes.has(saved?.theme) ? saved.theme : "original",
        fx: typeof saved?.fx === "boolean" ? saved.fx : true,
      };
    } catch {
      return { theme: "original", fx: true };
    }
  }

  function render() {
    const effects = preference.fx && !reducedMotion.matches;
    root.dataset.evaTheme = preference.theme;
    root.dataset.evaFx = effects ? "on" : "off";

    for (const shell of document.querySelectorAll("[data-eva-shell]")) {
      shell.dataset.theme = preference.theme;
      shell.toggleAttribute("data-fui", preference.theme !== "original");
      shell.dataset.halation = effects ? "on" : "off";
    }
    for (const control of document.querySelectorAll("select[data-eva-theme-control]")) {
      control.value = preference.theme;
    }
    for (const control of document.querySelectorAll("input[data-eva-fx-control]")) {
      control.checked = preference.fx;
    }
  }

  function save() {
    try {
      localStorage.setItem(key, JSON.stringify(preference));
    } catch {
      // The current page still works when storage is unavailable.
    }
    render();
  }

  render();
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", render, { once: true });
  }
  reducedMotion.addEventListener("change", render);
  document.addEventListener("evangelion:controls-ready", render);

  document.addEventListener("change", ({ target }) => {
    if (target.matches?.("select[data-eva-theme-control]") && themes.has(target.value)) {
      preference.theme = target.value;
      save();
    } else if (target.matches?.("input[data-eva-fx-control]")) {
      preference.fx = target.checked;
      save();
    }
  });

  window.addEventListener("storage", (event) => {
    if (event.key === key || event.key === null) {
      preference = readPreference(event.newValue);
      render();
    }
  });
})();

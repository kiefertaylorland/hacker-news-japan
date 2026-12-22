(() => {
  const root = document.documentElement;

  function render() {
    root.dataset.evaTheme = "original";
    root.dataset.evaFx = "off";

    for (const shell of document.querySelectorAll("[data-eva-shell]")) {
      shell.dataset.theme = "original";
      shell.removeAttribute("data-fui");
      shell.dataset.halation = "off";
    }
  }

  render();
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", render, { once: true });
  }
  document.addEventListener("evangelion:controls-ready", render);
})();

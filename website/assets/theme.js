// Set Swagger UI's native theme class before stylesheets load.
(() => {
  const key = "unofficial-htb-api.theme";
  const system = matchMedia("(prefers-color-scheme: dark)");
  let menu;
  function read() {
    try {
      const value = localStorage.getItem(key);
      if (value === "dark" || value === "light") return value;
    } catch {
      /* Storage may be disabled. */
    }
    return "system";
  }
  let preference = read();
  function apply() {
    const dark = preference === "system" ? system.matches : preference === "dark";
    document.documentElement.classList.toggle("dark-mode", dark);
    if (!menu) return;
    const summary = menu.querySelector("summary");
    for (const button of menu.querySelectorAll("button")) {
      const current = button.dataset.theme === preference;
      button.setAttribute("aria-pressed", String(current));
      if (current) {
        summary.replaceChildren(button.firstElementChild.cloneNode(true));
        summary.title = "Color theme (" + button.textContent + ")";
        summary.setAttribute("aria-label", summary.title);
      }
    }
  }
  apply();
  system.addEventListener("change", apply);
  window.addEventListener("storage", (event) => {
    if (event.key === key || event.key === null) {
      preference = read();
      apply();
    }
  });
  window.addEventListener("pageshow", (event) => {
    if (event.persisted) {
      preference = read();
      apply();
    }
  });
  document.addEventListener("DOMContentLoaded", () => {
    menu = document.querySelector(".appearance");
    menu.addEventListener("click", (event) => {
      const button = event.target.closest("button[data-theme]");
      if (!button) return;
      preference = button.dataset.theme;
      try {
        if (preference === "system") localStorage.removeItem(key);
        else localStorage.setItem(key, preference);
      } catch {
        /* Continue with the selection for this page. */
      }
      apply();
      menu.open = false;
      menu.querySelector("summary").focus({ preventScroll: true });
    });
    apply();
    menu.hidden = false;
  });
})();

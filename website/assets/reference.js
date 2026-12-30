(() => {
  "use strict";
  const $ = (s) => document.querySelector(s);
  const $$ = (s) => [...document.querySelectorAll(s)];
  const group = document.documentElement.dataset.group;
  const groups = $$(".group");
  const tags = groups.map((a) => a.dataset.tag);
  const directory = $("#directory"),
    query = $("#query"),
    list = $("#matches");
  const menus = $$("details");
  function dismiss(except) {
    for (const menu of menus) if (menu !== except) menu.open = false;
  }
  for (const menu of menus)
    menu.addEventListener("toggle", () => {
      if (menu.open) dismiss(menu);
      if (menu === directory && menu.open) list.scrollTop = 0;
    });
  document.addEventListener("click", (e) => {
    if (!e.target.closest(".menu,.lookup")) dismiss();
  });
  document.addEventListener("focusin", (e) => {
    if (!e.target.closest(".menu,.lookup")) dismiss();
  });
  const clean = (s) =>
    s
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, " ")
      .trim();
  const rows = $$(".match").map((a) => [
    a,
    clean(
      [...a.children].map((item) => item.textContent).join(" ") +
        " " +
        a.dataset.topic +
        " " +
        decodeURIComponent(a.hash),
    ),
  ]);
  function filter() {
    const terms = query.value
      .toLowerCase()
      .split(/[^a-z0-9]+/)
      .filter(Boolean);
    let count = 0;
    for (const [row, words] of rows) {
      row.hidden = !terms.every((t) => words.includes(t));
      if (!row.hidden) count++;
    }
    $("#none").hidden = !!count;
    $("#count").textContent = count + " endpoint" + (count === 1 ? "" : "s");
    list.scrollTop = 0;
  }
  query.addEventListener("input", () => {
    filter();
    directory.open = true;
  });
  query.addEventListener("click", () => (directory.open = true));
  query.addEventListener("focus", () => (directory.open = true));
  $("#api-close").onclick = () => {
    directory.open = false;
    directory.querySelector("summary").focus();
  };
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && menus.some((m) => m.open)) {
      e.preventDefault();
      const open = menus.find((m) => m.open);
      if (open === directory) {
        query.value = "";
        filter();
      }
      open.querySelector("summary").focus();
      dismiss();
    } else if (
      e.key === "/" &&
      !e.ctrlKey &&
      !e.metaKey &&
      !e.altKey &&
      !e.target.closest("input,select,textarea,[contenteditable],.dialog-ux")
    ) {
      e.preventDefault();
      query.focus();
      query.select();
      directory.open = true;
    } else if (e.target === query && e.key === "Enter") {
      e.preventDefault();
      list.querySelector("a:not([hidden])")?.click();
    } else if (
      (e.target === query || e.target.closest(".match")) &&
      ["ArrowDown", "ArrowUp"].includes(e.key)
    ) {
      e.preventDefault();
      const visible = rows.filter(([a]) => !a.hidden).map(([a]) => a);
      const next = visible.indexOf(e.target) + (e.key === "ArrowDown" ? 1 : -1);
      (visible[next] || query).focus();
    }
  });
  const jump = $(".jump");
  const closeGroups = () => jump.setAttribute("aria-expanded", "false");
  jump.onclick = () =>
    jump.setAttribute(
      "aria-expanded",
      jump.getAttribute("aria-expanded") === "false" ? "true" : "false",
    );
  let notice;
  $("#api-copy").onclick = async () => {
    const el = $("#base");
    try {
      await navigator.clipboard.writeText(el.textContent);
      $("#notice").textContent = "Copied";
    } catch {
      const range = document.createRange();
      range.selectNodeContents(el);
      getSelection().removeAllRanges();
      getSelection().addRange(range);
      $("#notice").textContent = "URL selected";
    }
    clearTimeout(notice);
    notice = setTimeout(() => ($("#notice").textContent = ""), 1600);
  };
  function current(tag) {
    for (const a of groups) {
      if (a.dataset.tag === tag) a.setAttribute("aria-current", "location");
      else a.removeAttribute("aria-current");
    }
  }
  if (!group) current(tags[0]);
  const mast = $(".mast");
  let jumpId = 0;
  function reveal(hash) {
    if (!hash.startsWith("#/")) return;
    let decoded;
    try {
      decoded = decodeURIComponent(hash);
    } catch {
      return;
    }
    const tag = decoded.split("/")[1];
    if (!group && tags.includes(tag)) current(tag);
    window.ui.layoutActions.parseDeepLinkHash(decoded);
    // Swagger virtualizes the list and scrolls its target to the viewport edge.
    // Leave room for the persistent unofficial label after that scroll settles.
    const [, , op] = decoded.split("/");
    const id = op
      ? "operations-" + tag.replaceAll(" ", "_") + "-" + op
      : "operations-tag-" + tag.replaceAll(" ", "_");
    const token = ++jumpId;
    let frames = 0,
      settled = 0,
      previousTop;
    function position() {
      if (jumpId !== token || ++frames > 90) return;
      const el = document.getElementById(id);
      const top = el?.getBoundingClientRect().top;
      if (el && top === previousTop && top > -48 && top < mast.offsetHeight) {
        if (++settled >= 3) {
          window.scrollBy(0, top - mast.offsetHeight - 14);
          return;
        }
      } else settled = 0;
      previousTop = top;
      requestAnimationFrame(position);
    }
    requestAnimationFrame(position);
  }
  function follow(e) {
    const a = e.target.closest("a");
    if (!a || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
    dismiss();
    closeGroups();
    // In the full reference, jump without reloading or losing the in-memory
    // authorization. Opening the sidebar link in another tab gives the group page.
    const localGroup = !group && a.dataset.tag;
    if (window.ui && (localGroup || a.getAttribute("href").startsWith("#/"))) {
      e.preventDefault();
      const hash = localGroup ? "#/" + encodeURIComponent(a.dataset.tag) : a.hash;
      if (location.hash !== hash) history.pushState(null, "", hash);
      reveal(hash);
      query.value = "";
      filter();
    }
  }
  $("#groups").addEventListener("click", follow);
  list.addEventListener("click", follow);
  window.addEventListener("hashchange", () => {
    if (window.ui) reveal(location.hash);
  });
  function ready() {
    // Keep the provenance visible when the authorization dialog covers the page.
    const authNotice = new MutationObserver(() => {
      const content = $("#swagger-ui .dialog-ux .modal-ux-content");
      if (!content || content.querySelector(".community-notice")) return;
      const notice = document.createElement("p");
      notice.className = "community-notice";
      notice.innerHTML =
        "<strong>Unofficial documentation by Gubarz.</strong> This project is not affiliated with or endorsed by Hack The Box.";
      content.prepend(notice);
    });
    authNotice.observe($("#swagger-ui"), { childList: true, subtree: true });
    const native = $("#swagger-ui .auth-wrapper .authorize");
    if (native) {
      const button = $("#authorize");
      button.hidden = false;
      button.onclick = () => $("#swagger-ui .auth-wrapper .authorize")?.click();
      const state = () =>
        (button.querySelector("span").textContent = $("#swagger-ui .auth-wrapper .authorize.locked")
          ? "Authorized"
          : "Authorize");
      new MutationObserver(state).observe($(".auth-wrapper"), {
        attributes: true,
        childList: true,
        subtree: true,
      });
      state();
    }
    // Swagger mounts just the visible portion of long references.
    let scrolling = false;
    function highlight() {
      scrolling = false;
      const visible = $$("#swagger-ui .opblock-tag,#swagger-ui .opblock");
      const here =
        visible.filter((e) => e.getBoundingClientRect().top <= mast.offsetHeight + 28).at(-1) ||
        visible[0];
      const tag =
        here?.dataset.tag ||
        tags.find(
          (t) =>
            here?.id.startsWith("operations-" + t + "-") ||
            here?.id.startsWith("operations-" + t.replaceAll(" ", "_") + "-"),
        );
      if (tag) current(tag);
    }
    if (!group)
      window.addEventListener(
        "scroll",
        () => {
          if (!scrolling) {
            scrolling = true;
            requestAnimationFrame(highlight);
          }
        },
        { passive: true },
      );
    if (location.hash.startsWith("#/")) requestAnimationFrame(() => reveal(location.hash));
  }
  if (!window.SwaggerUIBundle || !window.bundle) {
    const message = document.createElement("p");
    message.textContent =
      "Interactive requests are unavailable. Reload the page to retry or use the reference below.";
    $("#swagger-ui").before(message);
    return;
  }
  // Keep the complete component graph and all path-level parameters. Limit
  // only the operations and their tags when opening a group's own URL.
  const spec = window.bundle;
  if (group) {
    spec.tags = spec.tags?.filter((tag) => tag.name === group);
    for (const [path, item] of Object.entries(spec.paths)) {
      let matched = false;
      for (const [method, operation] of Object.entries(item)) {
        if (!operation?.operationId) continue;
        if (operation.tags.includes(group)) {
          operation.tags = [group];
          matched = true;
        } else delete item[method];
      }
      if (!matched) delete spec.paths[path];
    }
  }
  const loaded = new MutationObserver(() => {
    if (!$("#swagger-ui .opblock-tag")) return;
    loaded.disconnect();
    ready();
  });
  loaded.observe($("#swagger-ui"), { childList: true, subtree: true });
  window.ui = SwaggerUIBundle({
    spec,
    dom_id: "#swagger-ui",
    deepLinking: true,
    validatorUrl: null,
    persistAuthorization: false,
    docExpansion: "list",
    defaultModelsExpandDepth: 0,
    tagsSorter: (a, b) => tags.indexOf(a) - tags.indexOf(b),
    presets: [SwaggerUIBundle.presets.apis],
    layout: "BaseLayout",
  });
})();

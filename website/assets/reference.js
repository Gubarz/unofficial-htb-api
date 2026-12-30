(() => {
  "use strict";
  const $ = (s) => document.querySelector(s);
  const $$ = (s) => [...document.querySelectorAll(s)];
  // When reading the build from disk, directory URLs open a file listing.
  if (location.protocol === "file:") {
    for (const link of $$('a[href="./"], a[href="../"]')) link.href = pages.v4;
  }
  const group = document.documentElement.dataset.group;
  const groups = $$(".group");
  const tags = groups.map((a) => a.dataset.tag);
  const directory = $("#directory"),
    query = $("#query"),
    list = $("#matches");
  const menus = $$("details.menu, #directory");
  function dismiss(except) {
    for (const menu of menus) if (menu !== except) menu.open = false;
  }
  for (const menu of menus)
    menu.addEventListener("toggle", () => {
      if (menu.open) dismiss(menu);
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
  // Classic scripts also work when readers open the build directly from disk.
  function loadScript(src) {
    return new Promise((resolve, reject) => {
      const script = document.createElement("script");
      script.src = src;
      script.onload = resolve;
      script.onerror = reject;
      document.head.append(script);
    });
  }
  function buildRows() {
    return directory.dataset.versions.split(" ").flatMap((key) => {
      const { name, entries } = window.endpointIndex[key];
      return entries.map(({ method, path, id, summary, tags, aliases }) => {
        const local = key === document.documentElement.dataset.api && (!group || tags.includes(group));
        const tag = local && group ? group : tags[0];
        const link = document.createElement("a");
        link.className = "match " + method;
        link.href =
          (local ? "" : pages[key]) + "#/" + encodeURIComponent(tag) + "/" + encodeURIComponent(id);
        for (const [element, value] of [
          ["b", method.toUpperCase()],
          ["code", path],
          ["span", summary],
          ["small", name],
        ]) {
          const child = document.createElement(element);
          child.textContent = value;
          link.append(child);
        }
        return {
          link,
          id: id.toLowerCase(),
          words: clean([method, path, id, summary, name, ...tags, ...aliases].join(" ")),
        };
      });
    });
  }
  let index;
  function loadIndex() {
    if (!index) {
      $("#count").textContent = "Loading endpoints…";
      index = loadScript(directory.dataset.src)
        .then(buildRows)
        .catch(() => {
          index = null;
          $("#count").textContent = "Couldn’t load endpoints. Reopen to retry.";
        });
    }
    return index;
  }
  async function filter() {
    const rows = await loadIndex();
    if (!rows || !directory.open) return;
    const terms = clean(query.value).split(" ");
    const results = rows.filter(({ words }) => terms.every((term) => words.includes(term)));
    // A complete operation ID should win over another ID with the same prefix.
    if (terms[0]) results.sort((a, b) => Number(terms.includes(b.id)) - Number(terms.includes(a.id)));
    list.replaceChildren(...results.map((row) => row.link));
    $("#none").hidden = results.length > 0;
    $("#count").textContent = results.length + (results.length === 1 ? " endpoint" : " endpoints");
    list.scrollTop = 0;
  }
  directory.addEventListener("toggle", () => {
    if (directory.open) filter();
    else list.replaceChildren();
  });
  query.addEventListener("input", () => {
    if (directory.open) filter();
    else directory.open = true;
  });
  query.addEventListener("click", () => (directory.open = true));
  query.addEventListener("focus", () => (directory.open = true));
  $("#api-close").onclick = () => {
    directory.open = false;
    directory.querySelector("summary").focus();
  };
  document.addEventListener("keydown", async (e) => {
    if (e.key === "Escape" && menus.some((m) => m.open)) {
      e.preventDefault();
      const open = menus.find((m) => m.open);
      if (open === directory) {
        query.value = "";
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
      if (!list.firstChild) await filter();
      list.querySelector("a")?.click();
    } else if (
      (e.target === query || e.target.closest(".match")) &&
      ["ArrowDown", "ArrowUp"].includes(e.key)
    ) {
      e.preventDefault();
      if (!list.firstChild) await filter();
      const visible = [...list.children];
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
  const fallback = $("#static-reference");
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
    }
  }
  $("#groups").addEventListener("click", follow);
  list.addEventListener("click", follow);
  window.addEventListener("hashchange", () => {
    if (window.ui) reveal(location.hash);
  });
  function ready() {
    // Keep the HTML usable until Swagger actually renders its first group.
    fallback.hidden = true;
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
  // The parameters component is mounted only when an endpoint opens.
  // Keep examples entirely separate from Swagger's editable "Try it out" state.
  function examplePlugin({ React }) {
    const h = React.createElement;
    const copyPath = $("#api-copy path").getAttribute("d");
    const languages = fallback.dataset.languages?.split(" ");
    const examples = new Map();
    for (const row of fallback.querySelectorAll("[data-example]"))
      examples.set(row.dataset.operation, null);
    for (const sample of fallback.querySelectorAll("pre[data-language]")) {
      const id = sample.closest("[data-operation]").dataset.operation;
      if (!examples.has(id)) examples.set(id, {});
      examples.get(id)[sample.dataset.language] = sample.textContent;
    }
    // Share a single request across operations. Opening an endpoint or using
    // search alone should never download the code samples.
    let download;
    async function loadExamples() {
      download ??= loadScript(fallback.dataset.examples);
      try {
        await download;
        if (!window.requestExamples) throw new Error("Missing request examples");
        return window.requestExamples;
      } catch (error) {
        download = null;
        throw error;
      }
    }
    function Example({ id }) {
      const [codes, setCodes] = React.useState(() => examples.get(id));
      const [loading, setLoading] = React.useState(false);
      const [failed, setFailed] = React.useState(false);
      const [language, setLanguage] = React.useState("cURL");
      const [open, setOpen] = React.useState(false);
      const [status, setStatus] = React.useState("");
      const code = React.useRef();
      const timer = React.useRef();
      React.useEffect(() => () => clearTimeout(timer.current), []);
      async function requestExample(copy = false) {
        clearTimeout(timer.current);
        setStatus("");
        let samples = codes;
        if (!samples) {
          setLoading(true);
          setFailed(false);
          try {
            samples = (await loadExamples()).get(id);
            if (!samples) throw new Error("Missing example for " + id);
            setCodes(samples);
          } catch {
            setFailed(true);
            return;
          } finally {
            setLoading(false);
          }
        }
        if (!copy) {
          setOpen(true);
          return;
        }
        try {
          await navigator.clipboard.writeText(samples[language]);
          setStatus("Copied");
        } catch {
          setOpen(true);
          requestAnimationFrame(() => {
            if (!code.current) return;
            const range = document.createRange();
            range.selectNodeContents(code.current);
            getSelection().removeAllRanges();
            getSelection().addRange(range);
          });
          setStatus("Selected");
        }
        timer.current = setTimeout(() => setStatus(""), 1800);
      }
      return h(
        "div",
        { className: "request-example" },
        h(
          "div",
          { className: "example-controls" },
          h(
            "button",
            {
              type: "button",
              className: "example-toggle",
              "aria-expanded": open,
              disabled: loading,
              onClick: () => (open ? setOpen(false) : requestExample()),
            },
            h("span", null, "Request "),
            "example",
          ),
          h(
            "select",
            {
              "aria-label": "Example language",
              value: language,
              disabled: loading,
              onChange: (e) => {
                setLanguage(e.target.value);
                requestExample();
              },
            },
            (languages ?? Object.keys(codes)).map((name) => h("option", { key: name }, name)),
          ),
          h(
            "button",
            {
              type: "button",
              className: "example-copy",
              disabled: loading,
              onClick: () => requestExample(true),
              "aria-label": status || "Copy as " + language,
            },
            h(
              "svg",
              {
                viewBox: "0 0 24 24",
                className: "ico",
                "aria-hidden": true,
                fill: "none",
                stroke: "currentColor",
                strokeWidth: 1.8,
                strokeLinecap: "round",
                strokeLinejoin: "round",
              },
              h("path", { d: copyPath }),
            ),
            h("span", { "aria-live": "polite" }, status || "Copy"),
          ),
        ),
        loading && h("p", { role: "status" }, "Loading examples…"),
        failed && h("p", { role: "alert" }, "Couldn’t load examples. Try again."),
        open && h("pre", { ref: code, tabIndex: 0 }, codes[language]),
      );
    }
    return {
      wrapComponents: {
        parameters: (Original) => (props) => {
          const id = props.operation.get("operationId");
          return h(
            React.Fragment,
            null,
            examples.has(id) && h(Example, { key: id, id }),
            h(Original, props),
          );
        },
      },
    };
  }
  window.ui = SwaggerUIBundle({
    plugins: [examplePlugin],
    spec,
    dom_id: "#swagger-ui",
    deepLinking: true,
    validatorUrl: null,
    persistAuthorization: false,
    docExpansion: group && fallback.querySelectorAll(".static-operation").length === 1 ? "full" : "list",
    defaultModelsExpandDepth: 0,
    tagsSorter: (a, b) => tags.indexOf(a) - tags.indexOf(b),
    presets: [SwaggerUIBundle.presets.apis],
    layout: "BaseLayout",
  });
})();

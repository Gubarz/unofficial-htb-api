import { resolve } from "./examples.mjs";
import { icon } from "./icons.mjs";

const github = "https://github.com/Gubarz";
const repo = github + "/unofficial-htb-api";
const themes = ["System", "Light", "Dark"]
  .map(
    (name) =>
      `<button type="button" data-theme="${name.toLowerCase()}">${icon(name.toLowerCase())}${name}${icon("check")}</button>`,
  )
  .join("");

function escape(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}
function endpointCount(n) {
  return n === 1 ? "1 endpoint" : n + " endpoints";
}
function metadata(api, group) {
  if (group) {
    const count = endpointCount(group.entries.length);
    const example =
      group.entries.find((e) => e.method === "get" && e.path === "/" + group.tag.toLowerCase()) ??
      group.entries[0];
    const route = example.method.toUpperCase() + " " + example.path;
    const summary = example.op.summary?.trim();
    return {
      title: `${group.label} endpoints | Unofficial HTB ${api.name} API Docs`,
      description: `Unofficial Hack The Box ${api.name} API reference for ${group.label} (${count}). ${route}${summary ? " — " + summary : ""}`,
    };
  }
  if (api.key === "v4")
    return {
      title: "Unofficial Hack The Box API Documentation (HTB API v4 & v5)",
      description:
        "Community-maintained Hack The Box API documentation. Explore HTB Labs v4 and v5 endpoints, authentication, request examples, and downloadable OpenAPI specifications.",
    };
  return {
    title: `Unofficial Hack The Box ${api.name} API Documentation | Gubarz`,
    description: `Unofficial Hack The Box ${api.name} API reference by Gubarz. Search ${endpointCount(api.operations.length)} and download the OpenAPI specification.`,
  };
}

function header(apis, api, root) {
  function nav(other) {
    return `<a href="${root}${other.href}"${other === api ? ' aria-current="page"' : ""}>${other.name}</a>`;
  }
  return `<header class="mast">
 <div class="wrap bar">
  <a class="brand" href="${root}"><img src="${root}assets/mark.svg" width="32" height="34" alt=""><span><span class="unofficial">Unofficial</span> HTB API Docs</span></a>
  <nav class="versions" aria-label="API version">
   ${apis
     .filter((other) => other.labs)
     .map(nav)
     .join("")}
   <details class="menu">
    <summary${api.labs ? "" : ' aria-current="page"'}>${api.labs ? "Other APIs" : api.name}${icon("chevron")}</summary>
    <div>${apis
      .filter((other) => !other.labs)
      .map(nav)
      .join("")}</div>
   </details>
  </nav>
  <div class="tools">
   <details class="menu"><summary>${icon("code")}SDKs${icon("chevron")}</summary>
    <div><a href="${github}/gohtb">Go · gohtb ${icon("external")}</a><a href="${github}/pyhtb">Python · pyhtb ${icon("external")}</a></div>
   </details>
   <a class="git" href="${repo}" aria-label="View the unofficial documentation by Gubarz on GitHub">${icon("github")}<span>Gubarz</span></a>
  </div>
  <details class="menu appearance" hidden>
   <summary aria-label="Color theme">${icon("system")}</summary>
   <div role="group" aria-label="Color theme">${themes}</div>
  </details>
 </div>
</header>`;
}

function search(apis, api, root) {
  const versions = api.labs ? [api, ...apis.filter((v) => v.labs && v !== api)] : [api];
  return `<div class="lookup">
    <div class="search">${icon("search")}<input id="query" type="search" autocomplete="off" aria-label="Search endpoints" aria-controls="matches" aria-keyshortcuts="/" placeholder="Search ${api.labs ? "v4 and v5 " : ""}endpoints…"><kbd>/</kbd></div>
    <details id="directory" data-src="${root}assets/search.js" data-versions="${versions.map((v) => v.key).join(" ")}">
     <summary>${icon("list")}Endpoint index${icon("chevron")}</summary>
     <div class="results">
      <div class="result-title"><span id="count" role="status"></span><button id="api-close" type="button">Close</button></div>
      <nav id="matches" aria-label="Endpoint index"></nav>
      <p id="none" hidden>No matching endpoints. Try a method, path or topic.</p>
     </div>
    </details>
   </div>`;
}

function sidebar(api, group, root) {
  const links = api.sections.map((section) => {
    const href = api.sections.length > 1 ? root + section.file : "#/" + encodeURIComponent(section.tag);
    return `<a class="group" data-tag="${escape(section.tag)}" href="${href}"${section === group ? ' aria-current="page"' : ""}>${icon(section.tag)}<span>${escape(section.tag)}</span><b>${section.entries.length}</b></a>`;
  });
  return `<aside>
   <nav aria-label="Endpoint groups">
    <h2>Endpoints <span>${api.operations.length}</span></h2>
    <button class="jump" type="button" aria-expanded="false" aria-controls="groups">${icon("list")}<span>Browse ${links.length} group${links.length === 1 ? "" : "s"}</span>${icon("chevron")}</button>
    <div id="groups">${links.join("\n")}</div>
   </nav>
  </aside>`;
}

// Topic pages keep the full examples usable without scripts. On overview
// pages the matching group heading links to those same examples.
function codeExamples(example, id) {
  if (!example) return "";
  const choices = Object.entries(example).map(([language, sample], index) => {
    const key = id + "-" + index;
    return `<input class="visually-hidden" type="radio" id="${key}" name="${id}"${index === 0 ? " checked" : ""}><label for="${key}">${escape(language)}</label><pre data-language="${escape(language)}"><code>${escape(sample)}</code></pre>`;
  });
  return `<div class="static-samples" role="group" aria-label="Request examples">${choices.join("")}</div>`;
}

function inlineCode(value) {
  return escape(value).replace(/`([^`]+)`/g, "<code>$1</code>");
}

function parameterDetails(spec, parameters) {
  if (!parameters.length) return "";
  const items = parameters.map((param) => {
    const p = resolve(spec, param);
    const schema = resolve(spec, p.schema ?? p.content?.["application/json"]?.schema);
    const description = p.description ?? schema?.description;
    const choices = schema?.enum ?? schema?.items?.enum;
    const values = choices?.map((value) => `<code>${escape(value)}</code>`).join(", ");
    return `<div><dt><code>${escape(p.name)}</code> <small>${escape(p.in)}${p.required ? " · required" : ""}</small></dt><dd>${description ? inlineCode(description) : ""}${values ? `<span>Allowed values · ${values}</span>` : ""}</dd></div>`;
  });
  return `<dl class="static-parameters">${items.join("")}</dl>`;
}

function groupLinks(apis, api, group, root) {
  const links = [
    `<a class="all-endpoints" href="${root}${api.href}">${icon("back")}All ${api.name} endpoints</a>`,
  ];
  // Normalized labels already pair the singular/plural tag names used in Labs.
  if (api.labs) {
    for (const other of apis) {
      if (!other.labs || other === api) continue;
      const sibling = other.sections.find((s) => s.label === group.label);
      if (sibling) {
        const href = other.sections.length > 1 ? sibling.file : other.href;
        links.push(
          `<a href="${root}${href}">${escape(sibling.label)} in ${other.name}${icon("back")}</a>`,
        );
      }
    }
  }
  return `<nav class="group-links" aria-label="Related API pages">${links.join("")}</nav>`;
}

// Keep the API-wide list compact. Topic pages also document the request body
// and response formats, including the top-level fields in each JSON schema.
function messageDetails(spec, title, value, includeFields) {
  const message = resolve(spec, value);
  const formats = Object.entries(message.content ?? {}).map(([type, media]) => {
    let schema = resolve(spec, media.schema);
    const array = schema?.type === "array";
    if (array) schema = resolve(spec, schema.items);
    const fields = includeFields ? Object.keys(schema?.properties ?? {}) : [];
    const names = fields.map((name) => `<code>${escape(name)}</code>`).join(", ");
    return `<span><code>${escape(type)}</code>${names ? ` · ${array ? "Item fields" : "Fields"} · ${names}` : ""}</span>`;
  });
  return `<div><dt>${escape(title)}</dt><dd>${inlineCode(message.description ?? "")}${formats.join("")}</dd></div>`;
}

function responseDetails(spec, op) {
  const rows = Object.entries(op.responses ?? {}).map(([status, response]) =>
    messageDetails(spec, status, response, status.startsWith("2")),
  );
  return rows.length ? `<h3>Responses</h3><dl class="static-parameters">${rows.join("")}</dl>` : "";
}

function staticReference(api, group) {
  const sections = group ? [group] : api.sections;
  const inline = group || !api.examplesFile;
  return sections
    .map(({ tag, file, entries }, sectionIndex) => {
      const title =
        group || api.sections.length === 1 ? escape(tag) : `<a href="${file}">${escape(tag)}</a>`;
      const rows = entries.map(({ method, path, op, parameters, example }, index) => {
        const statuses = Object.keys(op.responses ?? {});
        const description = op.description?.trim();
        return `<details id="/${escape(tag)}/${escape(op.operationId)}" data-operation="${escape(op.operationId)}" class="static-operation ${method}"${!inline && example ? " data-example" : ""}${group && entries.length === 1 ? " open" : ""}>
         <summary><b>${method.toUpperCase()}</b> <code>${escape(path)}</code><span>${escape(op.summary ?? op.operationId)}</span>${icon("chevron")}</summary>
         <div class="static-body">
          ${description && description !== op.summary ? `<p>${inlineCode(description)}</p>` : ""}
          ${parameterDetails(api.spec, parameters)}
          ${group && op.requestBody ? `<dl class="static-parameters">${messageDetails(api.spec, "Request body", op.requestBody, true)}</dl>` : ""}
          ${inline ? codeExamples(example, "sample-" + sectionIndex + "-" + index) : ""}
          ${group ? responseDetails(api.spec, op) : statuses.length ? `<small>Responses · ${escape(statuses.join(", "))}</small>` : ""}
         </div>
        </details>`;
      });
      return `<section class="static-group" id="/${escape(tag)}"><h2>${title}</h2>${rows.join("\n")}</section>`;
    })
    .join("\n");
}

export function renderPage({ api, apis, group, canonical }) {
  const root = group ? "../" : "./";
  const { title, description } = metadata(api, group);
  const firstExample =
    !group && api.examplesFile && api.operations.find((entry) => entry.example)?.example;
  const exampleSource = firstExample
    ? ` data-examples="${root}${api.examplesFile}" data-languages="${escape(Object.keys(firstExample).join(" "))}"`
    : "";
  const heading =
    "Unofficial Hack The Box " + api.name + " API reference" + (group ? " for " + group.label : "");
  const pages = Object.fromEntries(apis.map(({ key, href }) => [key, root + href]));
  return `<!doctype html>
<html lang="en" data-api="${api.key}" data-group="${escape(group?.tag ?? "")}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${escape(title)}</title>
<meta name="author" content="Gubarz">
<meta name="description" content="${escape(description)}">
<meta name="theme-color" content="#101e32">
<link rel="canonical" href="${canonical}">
<meta property="og:title" content="${escape(title)}">
<meta property="og:description" content="${escape(description)}">
<meta property="og:type" content="website">
<meta property="og:url" content="${canonical}">
<link rel="icon" href="${root}assets/mark.svg" type="image/svg+xml">
<script>
  const pages=${JSON.stringify(pages)};
  if (location.protocol === "file:") pages.v4 += "index.html";
  const oldVersion=new URLSearchParams(location.search).get('version');
  if(Object.hasOwn(pages,oldVersion)) location.replace(pages[oldVersion]+location.hash);
</script>
<script src="${root}assets/theme.js"></script>
<link rel="stylesheet" href="${root}assets/swagger/swagger-ui.css">
<link rel="stylesheet" href="${root}assets/reference.css">
<script defer src="${root}assets/${api.key}.js"></script>
<script defer src="${root}assets/swagger/swagger-ui-bundle.js"></script>
<script defer src="${root}assets/reference.js"></script>
</head>
<body>
<a href="#reference" class="skip">Skip to API reference</a>
${header(apis, api, root)}
<main>
 <div class="hero">
  <div class="wrap intro">
   <h1 class="visually-hidden">${escape(heading)}</h1>
   ${search(apis, api, root)}
  </div>
 </div>
 <div id="reference" class="wrap reference">
  ${sidebar(api, group, root)}
  <section class="content" aria-label="${api.name} API reference">
   ${group ? groupLinks(apis, api, group, root) : ""}
   <div class="toolbar">
    <div class="server"><span>Base URL</span><code id="base">${escape(api.spec.servers[0].url)}</code><button id="api-copy" type="button" aria-label="Copy base URL" title="Copy base URL">${icon("copy")}</button><span role="status" id="notice"></span></div>
    <div class="actions">
     <a class="download" href="${root}${api.filename}" download>${icon("download")}OpenAPI YAML</a>
     <button id="authorize" type="button" hidden>${icon("key")}<span>Authorize</span></button>
    </div>
   </div>
   <noscript>Browse the endpoint groups below or download the OpenAPI YAML. Enable JavaScript for search and interactive requests.</noscript>
   <div id="swagger-ui"></div>
   <div id="static-reference"${exampleSource}>${staticReference(api, group)}</div>
  </section>
 </div>
</main>
<footer><div class="wrap"><span>Unofficial documentation maintained by Gubarz. This project is not affiliated with or endorsed by Hack The Box.</span><a href="${repo}/issues">Report a docs issue ${icon("external")}</a></div></footer>
</body></html>\n`;
}

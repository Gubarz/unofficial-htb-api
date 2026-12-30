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
    const example = group.entries[0];
    return {
      title: `${group.label} endpoints | Unofficial HTB ${api.name} API Docs`,
      description: `Unofficial Hack The Box ${api.name} reference for ${group.label}. Explore ${count}, including ${example.method.toUpperCase()} ${example.path}, with parameters and response schemas.`,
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
    return `<a href="${root}${other.file}"${other === api ? ' aria-current="page"' : ""}>${other.name}</a>`;
  }
  return `<header class="mast">
 <div class="wrap bar">
  <a class="brand" href="${root}index.html"><img src="${root}assets/mark.svg" width="32" height="34" alt=""><span><span class="unofficial">Unofficial</span> HTB API Docs</span></a>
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

function search(apis, api, group, root) {
  const versions = api.labs ? [api, ...apis.filter((v) => v.labs && v !== api)] : [api];
  const links = [];
  for (const version of versions) {
    const seen = new Set();
    for (const section of version.sections) {
      for (const { method, path, op } of section.entries) {
        if (seen.has(op)) continue;
        seen.add(op);
        const local = version === api && (!group || op.tags.includes(group.tag));
        const tag = local && group ? group.tag : section.tag;
        const target = local ? "" : root + version.file;
        const hash = "#/" + encodeURIComponent(tag) + "/" + encodeURIComponent(op.operationId);
        const topics = version.sections.filter((g) => op.tags.includes(g.tag)).map((g) => g.label);
        links.push(
          `<a class="match ${method}" data-topic="${escape(topics.join(" "))}" href="${target}${hash}"><b>${method.toUpperCase()}</b><code>${escape(path)}</code><span>${escape(op.summary ?? op.operationId)}</span><small>${version.name}</small></a>`,
        );
      }
    }
  }
  return `<div class="lookup">
    <div class="search">${icon("search")}<input id="query" type="search" autocomplete="off" aria-label="Search endpoints" aria-controls="matches" aria-keyshortcuts="/" placeholder="Search ${api.labs ? "v4 and v5 " : ""}endpoints…"><kbd>/</kbd></div>
    <details id="directory">
     <summary>${icon("list")}Endpoint index${icon("chevron")}</summary>
     <div class="results">
      <div class="result-title"><span id="count" role="status">${endpointCount(links.length)}</span><button id="api-close" type="button">Close</button></div>
      <nav id="matches" aria-label="Endpoint index">${links.join("\n")}</nav>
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

// The initial HTML remains usable when JavaScript is unavailable. Once Swagger
// is ready it replaces these summaries with the corresponding interactive rows.
function initialReference(api, group) {
  const sections = group ? [group] : api.sections;
  return sections
    .map(({ tag, file, entries }) => {
      const title =
        group || api.sections.length === 1 ? escape(tag) : `<a href="${file}">${escape(tag)}</a>`;
      const rows = entries.map(({ method, path, op, parameters }) => {
        const names = parameters
          .map(
            (param) =>
              param.name ?? api.spec.components?.parameters?.[param.$ref?.split("/").at(-1)]?.name,
          )
          .filter(Boolean);
        const statuses = Object.keys(op.responses ?? {});
        return `<div id="/${escape(tag)}/${escape(op.operationId)}" class="static-operation ${method}">
       <b>${method.toUpperCase()}</b> <code>${escape(path)}</code>
       <p>${escape(op.summary ?? op.operationId)}</p>
       ${names.length ? `<small>Parameters · ${escape(names.join(", "))}</small>` : ""}
       ${statuses.length ? `<small>Responses · ${escape(statuses.join(", "))}</small>` : ""}
      </div>`;
      });
      return `<section class="static-group" id="/${escape(tag)}"><h2>${title}</h2>${rows.join("\n")}</section>`;
    })
    .join("\n");
}

export function renderPage({ api, apis, group, canonical }) {
  const root = group ? "../" : "";
  const { title, description } = metadata(api, group);
  const heading =
    "Unofficial Hack The Box " + api.name + " API reference" + (group ? " for " + group.label : "");
  const pages = Object.fromEntries(apis.map(({ key, file }) => [key, root + file]));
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
   ${search(apis, api, group, root)}
  </div>
 </div>
 <div id="reference" class="wrap reference">
  ${sidebar(api, group, root)}
  <section class="content" aria-label="${api.name} Swagger UI">
   ${group ? `<a class="all-endpoints" href="${root}${api.file}">${icon("back")}All ${api.name} endpoints</a>` : ""}
   <div class="toolbar">
    <div class="server"><span>Base URL</span><code id="base">${escape(api.spec.servers[0].url)}</code><button id="api-copy" type="button" aria-label="Copy base URL" title="Copy base URL">${icon("copy")}</button><span role="status" id="notice"></span></div>
    <div class="actions">
     <a class="download" href="${root}${api.filename}" download>${icon("download")}OpenAPI YAML</a>
     <button id="authorize" type="button" hidden>${icon("key")}<span>Authorize</span></button>
    </div>
   </div>
   <noscript>Enable JavaScript for interactive requests. The endpoint index and YAML download work without it.</noscript>
   <div id="swagger-ui">${initialReference(api, group)}</div>
  </section>
 </div>
</main>
<footer><div class="wrap"><span>Unofficial documentation maintained by Gubarz. This project is not affiliated with or endorsed by Hack The Box.</span><a href="${repo}/issues">Report a docs issue ${icon("external")}</a></div></footer>
</body></html>\n`;
}

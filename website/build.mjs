import { cpSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { parse } from "yaml";
import { requestExample } from "./examples.mjs";
import { renderPage } from "./template.mjs";

const root = new URL("../docs/", import.meta.url);
const output = join(import.meta.dirname, "dist");
const base = "https://gubarz.github.io/unofficial-htb-api/";
const versions = [
  ["v4", "Labs v4"],
  ["v5", "Labs v5"],
  ["ctf", "CTF"],
  ["core", "Core"],
  ["experience", "Experience v1", "experience.v1"],
];
const labels = new Map(
  Object.entries({
    Connection: "VPN connections",
    Connections: "VPN connections",
    User: "Users",
    Team: "Teams",
    VM: "Virtual machines",
    Ranking: "Rankings",
    Review: "Reviews",
    Prolabs: "Pro Labs",
    Season: "Seasons",
    University: "Universities",
  }),
);
const methods = new Set(["get", "post", "put", "patch", "delete", "head", "options", "trace"]);

function readAPI([key, name, suffix = key]) {
  const filename = `openapi.${suffix}.yaml`;
  const source = new URL(filename, root);
  const spec = parse(readFileSync(source, "utf8"));
  const groups = new Map();
  const operations = [];
  for (const [path, item] of Object.entries(spec.paths)) {
    for (const [method, op] of Object.entries(item)) {
      if (!methods.has(method)) continue;
      if (!op.operationId || !op.tags?.length) {
        throw new Error(
          `${filename}: ${method} ${path} needs tags and an operationId for Swagger links`,
        );
      }
      const entry = {
        method,
        path,
        op,
        parameters: [...(item.parameters ?? []), ...(op.parameters ?? [])],
      };
      entry.example = requestExample(spec, entry);
      operations.push(entry);
      // Count a route once in search but include it in every tag shown by Swagger.
      for (const tag of op.tags) {
        if (!groups.has(tag)) {
          const label = labels.get(tag) ?? tag;
          const slug = label
            .toLowerCase()
            .replace(/[^a-z0-9]+/g, "-")
            .replace(/^-|-$/g, "");
          if (!slug) throw new Error(`Cannot create a page for ${tag}`);
          groups.set(tag, { tag, label, file: `${key}/${slug}.html`, entries: [] });
        }
        groups.get(tag).entries.push(entry);
      }
    }
  }
  const sections = [...groups.values()].sort((a, b) => a.tag.localeCompare(b.tag, "en"));
  if (!sections.length) throw new Error(`No endpoints found in ${filename}`);
  return {
    key,
    name,
    spec,
    filename,
    source,
    sections,
    operations,
    // A single-group API is its own topic page and keeps the examples inline.
    examplesFile: sections.length > 1 ? `assets/examples-${key}.js` : null,
    labs: key === "v4" || key === "v5",
    href: key === "v4" ? "" : key + ".html",
  };
}

// Match the sidebar order, keeping multi-tag operations searchable under
// every tag without showing the same result twice.
function searchIndex(api) {
  const entries = new Map();
  for (const { tag, label, entries: operations } of api.sections) {
    for (const { method, path, op } of operations) {
      const id = op.operationId;
      if (!entries.has(id)) {
        entries.set(id, { method, path, id, summary: op.summary ?? id, tags: [], aliases: [] });
      }
      const entry = entries.get(id);
      entry.tags.push(tag);
      if (label !== tag) entry.aliases.push(label);
    }
  }
  return { name: api.name, entries: [...entries.values()] };
}

function copyAssets() {
  const assets = join(output, "assets");
  cpSync(join(import.meta.dirname, "assets"), assets, { recursive: true });
  const packages = join(import.meta.dirname, "node_modules");
  for (const font of ["inter", "jetbrains-mono", "sora"]) {
    const src = join(packages, "@fontsource-variable", font);
    cpSync(join(src, "files", font + "-latin-wght-normal.woff2"), join(assets, font, font + ".woff2"));
    cpSync(join(src, "LICENSE"), join(assets, font, "LICENSE.txt"));
  }
  for (const file of [
    "swagger-ui.css",
    "swagger-ui-bundle.js",
    "swagger-ui-bundle.js.LICENSE.txt",
    "LICENSE",
    "NOTICE",
  ]) {
    cpSync(join(packages, "swagger-ui-dist", file), join(assets, "swagger", file));
  }
}

const apis = versions.map(readAPI);
const urls = new Set();
function writePage(api, group) {
  const href = group?.file ?? api.href;
  const file = href || "index.html";
  const canonical = new URL(href, base).href;
  if (urls.has(canonical)) throw new Error(`Duplicate page: ${canonical}`);
  urls.add(canonical);
  writeFileSync(join(output, file), renderPage({ api, apis, group, canonical }));
}

// Only dist/ is disposable. Preserve the release bundles byte for byte.
rmSync(output, { recursive: true, force: true });
copyAssets();
const directory = Object.fromEntries(apis.map((api) => [api.key, searchIndex(api)]));
writeFileSync(
  join(output, "assets", "search.js"),
  `window.endpointIndex=${JSON.stringify(directory)};\n`,
);
for (const api of apis) {
  cpSync(api.source, join(output, api.filename));
  writeFileSync(join(output, "assets", api.key + ".js"), `window.bundle=${JSON.stringify(api.spec)};\n`);
  if (api.examplesFile) {
    const examples = api.operations
      .filter((entry) => entry.example)
      .map((entry) => [entry.op.operationId, entry.example]);
    writeFileSync(
      join(output, api.examplesFile),
      `window.requestExamples=new Map(${JSON.stringify(examples)});\n`,
    );
  }
  writePage(api);
  // Single-group APIs already have a dedicated URL.
  if (api.sections.length > 1) {
    mkdirSync(join(output, api.key));
    for (const group of api.sections) writePage(api, group);
  }
  console.log(`${api.name}: ${api.operations.length} endpoints in ${api.sections.length} groups`);
}
writeFileSync(
  join(output, "sitemap.xml"),
  `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${[...urls].map((url) => `  <url><loc>${url}</loc></url>`).join("\n")}
</urlset>
`,
);
console.log(`Built ${urls.size} pages in ${output}`);

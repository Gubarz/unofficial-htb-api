import { snippetz } from "@scalar/snippetz";

const snippets = snippetz();

export function resolve(spec, value) {
  if (!value?.$ref) return value;
  return value.$ref
    .slice(2)
    .split("/")
    .reduce((node, key) => node?.[key.replaceAll("~1", "/").replaceAll("~0", "~")], spec);
}

// Never read runtime Swagger state. Copy always uses the published example.
export function requestExample(spec, { method, path, op, parameters }) {
  const params = parameters.map((p) => resolve(spec, p));
  const headers = [];
  const security = op.security ?? spec.security;
  if (security?.length && !security.some((s) => !Object.keys(s).length)) {
    if (
      !security.some(
        (s) =>
          Object.keys(s).length === 1 &&
          spec.components.securitySchemes[Object.keys(s)[0]]?.scheme === "bearer",
      )
    )
      return;
    headers.push({ name: "Authorization", value: "Bearer YOUR_TOKEN" });
  }
  const url = (op.servers ?? spec.paths[path].servers ?? spec.servers)[0].url + path;
  const request = { url, method: method.toUpperCase(), headers, queryString: [] };
  const add = (name, value) => request.queryString.push({ name, value: String(value) });
  const hasTags = params.some((p) => p.name === "tags" && p.example && p.schema?.type === "object");
  for (const p of params) {
    const json = p.content?.["application/json"];
    const schema = resolve(spec, json?.schema ?? p.schema);
    const placeholder = "YOUR_" + p.name.replace(/([a-z])([A-Z])/g, "$1_$2").toUpperCase();
    if (p.in === "path") {
      const value = p.example ?? schema?.example ?? placeholder;
      request.url = request.url.replace("{" + p.name + "}", encodeURIComponent(value));
      continue;
    }
    if (p.in !== "query") {
      if (p.required) return;
      continue;
    }
    // Use explicit parameter examples for optional filters. Avoid combining
    // every unrelated schema example (e.g. a keyword) in the same request.
    let value = p.example ?? json?.example;
    if (p.required) value ??= schema?.example ?? schema?.enum?.[0] ?? placeholder;
    if (json && schema?.minItems === 1 && schema.items?.enum?.length) value ??= [schema.items.enum[0]];
    // Labs documents tag filters for retired content.
    if (hasTags && p.name === "state" && schema?.items?.enum?.includes("retired")) value ??= ["retired"];
    if (value === undefined) continue;
    if (json) add(p.name, JSON.stringify(value));
    else if (p.style && p.style !== "form") return;
    else if (Array.isArray(value)) {
      if (p.explode === false) add(p.name, value.join(","));
      else value.forEach((v) => add(p.name, v));
    } else if (value && typeof value === "object") {
      if (p.explode === false) return;
      for (const [name, values] of Object.entries(value)) {
        for (const v of [values].flat()) add(name, v);
      }
    } else add(p.name, value);
  }
  if (request.url.includes("{")) return;
  if (op.requestBody) {
    const json = resolve(spec, op.requestBody)?.content?.["application/json"];
    if (!json) return;
    const schema = resolve(spec, json.schema);
    let body = json.example ?? schema?.example;
    if (body === undefined) {
      const fields = Object.entries(schema?.properties ?? {});
      if (!fields.length || fields.some(([, field]) => resolve(spec, field)?.example === undefined))
        return;
      body = Object.fromEntries(fields.map(([key, field]) => [key, resolve(spec, field).example]));
    }
    if (schema?.required?.some((key) => !Object.hasOwn(body, key))) return;
    headers.push({ name: "Content-Type", value: "application/json" });
    request.postData = { mimeType: "application/json", text: JSON.stringify(body) };
  }
  const generate = (language, client) => snippets.print(language, client, request);
  const codes = {
    cURL: generate("shell", "curl"),
    Python:
      "import requests\n\nresponse = " +
      generate("python", "requests") +
      "\nresponse.raise_for_status()\nprint(response.text)",
    Go: generate("go", "native"),
    JavaScript: generate("js", "fetch"),
    PowerShell: generate("powershell", "restmethod"),
    "C#": "using System.Net.Http;\nusing System.Net.Http.Headers;\n\n" + generate("csharp", "httpclient"),
    Rust: generate("rust", "reqwest"),
  };
  return codes;
}

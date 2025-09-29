import { Hono } from "hono";
import { cors } from "hono/cors";
import { serveStatic } from "hono/deno";
// @ts-ignore
import indexHTML from "./templates/index.html" with { type: "text" };
import manifestJSON from "./templates/manifest.json" with { type: "json" };

function template(input: string, mapping: Record<string, string> = {}) {
  return Object.entries(mapping).reduce((acc, [key, value]) => {
    return acc.replaceAll(`{{${key}}}`, value);
  }, input);
}

const app = new Hono();

app.use("*", (c, next) => {
  c.header("Access-Control-Allow-Private-Network", "true");
  return next();
})

app.use("*", cors());

function asJSON(value: unknown): string {
  return JSON.stringify(value).replace(/"/g, '&quot;');
}

app.get("/", (c) => {
  const url = new URL(c.req.url);
  return c.html(template(indexHTML, {
    WORKBENCH_WEB_CONFIGURATION: asJSON({
      "productConfiguration": {
        "nameShort": "The Editor",
        "nameLong": "The Editor",
        "applicationName": "code-web-sample",
        "dataFolderName": ".vscode-web-sample",
        "extensionsGallery": {
          "serviceUrl": "https://open-vsx.org/vscode/gallery",
          "itemUrl": "https://open-vsx.org/vscode/item",
          "resourceUrlTemplate":
            "https://openvsxorg.blob.core.windows.net/resources/{publisher}/{name}/{version}/{path}",
        },
        "extensionEnabledApiProposals": {},
        /** IMPORTANT CONFIG TO MAKE webWorkerExtensionHostIframe.html work */
        "webEndpointUrlTemplate": "https://unpkg.com/code-oss@1.104.2",
        "quality": "stable",
      },
      "folderUri": {
        "scheme": "memfs",
        "authority": url.host,
        "query": "?",
        "path": "/",
      },
      "additionalBuiltinExtensions": [
        {
          "scheme": url.protocol.replace(":", ""),
          "authority": url.host,
          "path": "/static/extension/dist",
        },
      ],
    }),
  }));
});

app.get("/manifest.json", (c) => c.json(manifestJSON));

const staticFiles = [
  "package.json", "extension.js", "extension.js.map", "package.nls.json",
]

for (const file of staticFiles) {
  app.get(`/static/extension/dist/${file}`, (c) => {
    return c.body(Deno.readFileSync(`./extension/dist/${file}`), 200, {
      "Content-Type": file.endsWith(".json") ? "application/json" : "application/javascript",
    });
  });
}

// FIXME: Hono's serveStatic not working, so we use the above loop to serve static files.

// // https://hono.dev/docs/getting-started/deno#serve-static-files
app.use(
  "/static/extension/*",
  serveStatic({ root: "./extension/dist" }),
);

export default app;

import { createServer } from "node:http";
import { readFile, stat } from "node:fs/promises";
import { extname, join, sep } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("./dist/", import.meta.url));
const port = Number(process.env.PORT || 4173);
const types = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".webmanifest": "application/manifest+json",
  ".png": "image/png",
  ".svg": "image/svg+xml",
  ".ico": "image/x-icon",
  ".woff2": "font/woff2",
};

const server = createServer(async (request, response) => {
  try {
    const url = new URL(request.url || "/", "http://localhost");
    const relative = decodeURIComponent(url.pathname).replace(/^\/+/, "");
    const candidate = join(root, relative);
    if (candidate !== root && !candidate.startsWith(root.endsWith(sep) ? root : root + sep)) {
      response.writeHead(403);
      response.end();
      return;
    }
    let target = candidate;
    let isFile = false;
    try {
      isFile = (await stat(candidate)).isFile();
    } catch {
      isFile = false;
    }
    if (!isFile) target = join(root, "index.html");
    const body = await readFile(target);
    const extension = extname(target);
    const headers = {
      "Content-Type": types[extension] || "application/octet-stream",
    };
    if (target.endsWith(`${sep}sw.js`) || target.includes(`${sep}workbox-`)) {
      headers["Cache-Control"] = "no-cache";
    }
    response.writeHead(200, headers);
    response.end(body);
  } catch {
    response.writeHead(500);
    response.end("error");
  }
});

server.listen(port, "0.0.0.0");

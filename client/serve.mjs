import { createReadStream, existsSync, statSync } from "node:fs";
import { createServer } from "node:http";
import { dirname, extname, join, normalize, sep } from "node:path";
import { fileURLToPath } from "node:url";

const root = dirname(dirname(fileURLToPath(import.meta.url)));
const host = "127.0.0.1";
const port = Number(process.env.PORT || 4173);

const types = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".wasm": "application/wasm",
  ".glb": "model/gltf-binary",
  ".png": "image/png",
};

function localPath(urlPath) {
  const clean = decodeURIComponent(urlPath.split("?")[0]);
  if (clean.includes("\0")) return null;
  let rel = null;
  if (clean === "/") rel = join("client", "index.html");
  else if (clean.startsWith("/client/")) rel = clean.slice(1);
  else if (clean.startsWith("/sim/src/") && clean.endsWith(".mjs")) rel = clean.slice(1);
  else if (clean.startsWith("/art/export/") && (clean.endsWith(".glb") || clean.endsWith(".png"))) rel = clean.slice(1);
  else if (clean.startsWith("/vendor/three/")) rel = join("node_modules", "three", clean.slice("/vendor/three/".length));
  if (!rel) return null;
  const full = normalize(join(root, rel));
  if (full !== root && !full.startsWith(root + sep)) return null;
  return full;
}

const server = createServer((req, res) => {
  if (req.method !== "GET" && req.method !== "HEAD") {
    res.writeHead(405).end();
    return;
  }
  const path = localPath(req.url || "/");
  if (!path || !existsSync(path) || !statSync(path).isFile()) {
    res.writeHead(404).end("not found");
    return;
  }
  res.writeHead(200, { "content-type": types[extname(path)] || "application/octet-stream" });
  if (req.method === "HEAD") {
    res.end();
    return;
  }
  createReadStream(path).pipe(res);
});

server.listen(port, host, () => {
  process.stdout.write(`http://${host}:${port}/\n`);
});

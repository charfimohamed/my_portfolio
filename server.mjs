import { createServer } from "node:http";
import { createReadStream } from "node:fs";
import { stat } from "node:fs/promises";
import { extname, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";

const { values } = parseArgs({ options: { port: { type: "string" }, dist: { type: "boolean" } } });
const publicDir = fileURLToPath(new URL(values.dist ? "./dist/" : "./public/", import.meta.url));
const port = Number(values.port ?? process.env.PORT ?? 4321);
const mime = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".xml": "application/xml; charset=utf-8",
  ".txt": "text/plain; charset=utf-8",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".webp": "image/webp",
  ".svg": "image/svg+xml",
  ".woff2": "font/woff2",
  ".mp4": "video/mp4",
  ".vtt": "text/vtt; charset=utf-8",
  ".mp3": "audio/mpeg",
  ".pdf": "application/pdf",
  ".bin": "application/octet-stream",
};

async function serve(req, res) {
  const url = new URL(req.url, "http://localhost");
  if (!["GET", "HEAD"].includes(req.method)) {
    res.writeHead(405, { Allow: "GET, HEAD" }).end();
    return;
  }

  if (!values.dist && ["/intro", "/intro/", "/intro/index.html"].includes(url.pathname)) {
    res.writeHead(302, { Location: "/" + url.search, "Cache-Control": "no-store" }).end();
    return;
  }

  const pathname = decodeURIComponent(url.pathname);
  let file = resolve(publicDir, "." + pathname);
  if (file !== resolve(publicDir) && !file.startsWith(resolve(publicDir) + sep)) {
    res.writeHead(404).end();
    return;
  }
  let info = await stat(file);
  if (info.isDirectory()) {
    if (!url.pathname.endsWith("/")) {
      res.writeHead(308, { Location: url.pathname + "/" + url.search }).end();
      return;
    }
    file = resolve(file, "index.html");
    info = await stat(file);
  }
  if (!info.isFile()) {
    res.writeHead(404).end();
    return;
  }
  const extension = extname(file);
  const headers = {
    "Content-Type": mime[extension] ?? "application/octet-stream",
    "Content-Length": info.size,
    "Cache-Control": values.dist && pathname.startsWith("/assets/") ? "public, max-age=31536000, immutable" : "no-cache",
  };
  let range;
  if ([".mp3", ".mp4", ".pdf"].includes(extension)) {
    headers["Accept-Ranges"] = "bytes";
    // Unsupported range sets and requests with an unverifiable If-Range use the full file.
    const match = !req.headers["if-range"] && /^bytes=(\d*)-(\d*)$/i.exec(req.headers.range?.trim() ?? "");
    if (match && (match[1] || match[2])) {
      const start = match[1] ? Number(match[1]) : Math.max(0, info.size - Number(match[2]));
      const end = match[1] && match[2] ? Math.min(Number(match[2]), info.size - 1) : info.size - 1;
      if (start > end) {
        res.writeHead(416, { ...headers, "Content-Range": `bytes */${info.size}`, "Content-Length": 0 }).end();
        return;
      }
      range = { start, end };
      headers["Content-Range"] = `bytes ${start}-${end}/${info.size}`;
      headers["Content-Length"] = end - start + 1;
    }
  }
  res.writeHead(range ? 206 : 200, headers);
  if (req.method === "HEAD") res.end();
  else {
    const stream = createReadStream(file, range);
    res.on("close", () => stream.destroy());
    stream.on("error", () => res.destroy());
    stream.pipe(res);
  }
}

const server = createServer((req, res) => {
  serve(req, res).catch((error) => {
    const status = ["ENOENT", "ENOTDIR"].includes(error.code)
      ? 404
      : error instanceof URIError || error.code === "ERR_INVALID_URL"
        ? 400
        : 500;
    if (status === 500) console.error(error);
    if (!res.headersSent) res.writeHead(status, { "Content-Type": "text/plain" });
    res.end(status === 404 ? "Page not found" : "Unable to serve this request");
  });
}).listen(port, "127.0.0.1", () => {
  console.log(`Mohamed Charfi’s portfolio is ready at http://127.0.0.1:${server.address().port}/`);
});

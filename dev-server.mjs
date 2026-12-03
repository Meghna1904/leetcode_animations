import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { extname, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { stripTypeScriptTypes } from "node:module";
import problemMetadata from "./api/problem-metadata.js";

const root = resolve(fileURLToPath(new URL(".", import.meta.url)));
const port = Number(process.env.PORT || 4173);
const contentTypes = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".ico": "image/x-icon",
  ".js": "text/javascript; charset=utf-8",
  ".png": "image/png",
  ".ts": "text/javascript; charset=utf-8",
  ".webmanifest": "application/manifest+json; charset=utf-8",
};
const publicRoot = resolve(root, "public");

createServer(async (request, response) => {
  try {
    const pathname = decodeURIComponent(new URL(request.url || "/", "http://localhost").pathname);
    if (pathname === "/api/problem-metadata") return await problemMetadata(request, response);
    const relativePath = pathname === "/" ? "index.html" : pathname.slice(1);
    let absolutePath = resolve(root, relativePath);
    if (!absolutePath.startsWith(root + sep) && absolutePath !== resolve(root, "index.html")) {
      response.writeHead(403).end("Forbidden");
      return;
    }

    // Browser module imports omit the .ts extension; resolve those to source files.
    if (!extname(absolutePath)) absolutePath += ".ts";

    const extension = extname(absolutePath);
    const file = await readFile(absolutePath).catch(error => {
      if (error.code !== "ENOENT" && error.code !== "ENOTDIR") throw error;
      const publicPath = resolve(publicRoot, relativePath);
      if (!publicPath.startsWith(publicRoot + sep) || !Object.hasOwn(contentTypes, extension) || extension === ".ts") throw error;
      return readFile(publicPath);
    });
    const content = extension === ".ts"
      ? stripTypeScriptTypes(file.toString("utf8"), { mode: "strip", sourceUrl: pathname })
      : file;

    response.writeHead(200, {
      "Content-Type": contentTypes[extension] || "application/octet-stream",
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
    });
    response.end(content);
  } catch {
    response.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
    response.end("Not found");
  }
}).listen(port, "127.0.0.1", () => {
  console.log(`DSA Animations is running at http://127.0.0.1:${port}`);
});


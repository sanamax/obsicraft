#!/usr/bin/env node
// Dependency-free production server; also copied to the user-local installation.
import http from "node:http";
import { createReadStream } from "node:fs";
import { stat } from "node:fs/promises";
import { basename, dirname, resolve, extname, sep } from "node:path";
import { fileURLToPath } from "node:url";

const args = process.argv.slice(2);
let host = process.env.OBSICRAFT_HOST || "127.0.0.1";
let port = process.env.OBSICRAFT_PORT || "4173";
for (let i = 0; i < args.length; i++) {
  if (args[i] === "--help" || args[i] === "-h") {
    console.log(`Obsicraft — локальный второй мозг

Запуск: obsicraft [--port 4173] [--host 127.0.0.1]
Из исходников: npm start -- [--port 4173]

Откройте http://localhost:4173. Остановка: Ctrl+C.
Переменные: OBSICRAFT_PORT, OBSICRAFT_HOST.
По умолчанию доступ разрешён только с этого компьютера.
Для доступа по сети: --host 0.0.0.0 (без авторизации; используйте доверенную сеть).
Микрофон и доступ к vault требуют localhost либо HTTPS.`);
    process.exit(0);
  }
  if (
    (args[i] === "--host" || args[i] === "--port") &&
    args[i + 1] &&
    !args[i + 1].startsWith("--")
  ) {
    if (args[i] === "--host") host = args[++i];
    else port = args[++i];
  } else {
    console.error(
      `Неизвестный или неполный аргумент: ${args[i]}. Используйте --help.`,
    );
    process.exit(1);
  }
}
if (!/^\d+$/.test(String(port)) || Number(port) < 1 || Number(port) > 65535) {
  console.error("Порт должен быть целым числом от 1 до 65535.");
  process.exit(1);
}
port = Number(port);
const here = dirname(fileURLToPath(import.meta.url));
// In the repository: scripts/serve.mjs; installed: server.mjs next to dist/.
const root = resolve(
  here,
  basename(fileURLToPath(import.meta.url)) === "serve.mjs" ? "../dist" : "dist",
);
try {
  await stat(resolve(root, "index.html"));
} catch {
  console.error(
    "Не найдена сборка Obsicraft. Выполните npm ci && npm run build.",
  );
  process.exit(1);
}
const types = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".webp": "image/webp",
  ".ico": "image/x-icon",
  ".woff": "font/woff",
  ".woff2": "font/woff2",
};
const server = http.createServer(async (request, response) => {
  response.setHeader("X-Content-Type-Options", "nosniff");
  response.setHeader("Referrer-Policy", "same-origin");
  if (request.method !== "GET" && request.method !== "HEAD") {
    response.writeHead(405, { Allow: "GET, HEAD" });
    response.end();
    return;
  }
  let pathname;
  try {
    pathname = decodeURIComponent(
      new URL(request.url, "http://localhost").pathname,
    );
  } catch {
    response.writeHead(400);
    response.end("Bad request");
    return;
  }
  if (pathname.includes("\0") || pathname.includes("\\")) {
    response.writeHead(400);
    response.end("Bad request");
    return;
  }
  let file = resolve(root, "." + pathname);
  if (file !== root && !file.startsWith(root + sep)) {
    response.writeHead(403);
    response.end("Forbidden");
    return;
  }
  try {
    let details;
    try {
      details = await stat(file);
    } catch (error) {
      if (error.code !== "ENOENT" && error.code !== "ENOTDIR") throw error;
    }
    if (
      details?.isDirectory() ||
      (!details &&
        !extname(pathname) &&
        request.headers.accept?.includes("text/html"))
    ) {
      file = resolve(root, "index.html");
      details = await stat(file);
    }
    if (!details?.isFile()) {
      response.writeHead(404);
      response.end("Not found");
      return;
    }
    response.writeHead(200, {
      "Content-Type": types[extname(file)] || "application/octet-stream",
      "Content-Length": details.size,
      "Cache-Control":
        file === resolve(root, "index.html")
          ? "no-cache"
          : "public, max-age=3600",
    });
    if (request.method === "HEAD") {
      response.end();
      return;
    }
    const stream = createReadStream(file);
    stream.on("error", () => response.destroy());
    response.on("close", () => stream.destroy());
    stream.pipe(response);
  } catch {
    if (!response.headersSent) response.writeHead(500);
    response.end("Internal server error");
  }
});
server.on("error", (error) => {
  console.error(
    error.code === "EADDRINUSE"
      ? `Порт ${port} уже занят. Укажите другой: --port ${port + 1}`
      : `Ошибка сервера: ${error.message}`,
  );
  process.exitCode = 1;
});
server.listen(port, host, () => {
  console.log(
    `\n✧ Obsicraft готов: http://${host === "127.0.0.1" ? "localhost" : host.includes(":") ? `[${host}]` : host}:${port}\nОстановка: Ctrl+C\n\nВАЖНО: Не закрывайте это окно!\nПри закрытии окна сервер Obsicraft остановится, и приложение станет недоступно.\nЧтобы убрать окно с экрана, просто сверните его.\n`,
  );
});

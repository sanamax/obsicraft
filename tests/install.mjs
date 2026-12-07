import { execFileSync, spawn } from "node:child_process";
import {
  mkdtemp,
  mkdir,
  cp,
  readFile,
  writeFile,
  rm,
  stat,
} from "node:fs/promises";
import { tmpdir } from "node:os";
import { resolve, join } from "node:path";
import { once } from "node:events";
import net from "node:net";
import assert from "node:assert/strict";

const project = resolve(import.meta.dirname, "..");
const temp = await mkdtemp(join(tmpdir(), "obsicraft-installer-test-"));
const source = join(temp, "source");
// Deliberately include spaces and shell metacharacters in paths.
const install = join(temp, "user's space $HOME", "scripts");
const bin = join(temp, "bin directory");
let server;
function run(command, args, options = {}) {
  return execFileSync(command, args, {
    encoding: "utf8",
    stdio: "pipe",
    ...options,
  });
}
try {
  await mkdir(source);
  for (const name of [
    "src",
    "scripts",
    "package.json",
    "package-lock.json",
    "index.html",
    "vite.config.js",
    "LICENSE",
  ]) {
    await cp(join(project, name), join(source, name), { recursive: true });
  }
  run("git", ["init", "--initial-branch=main", source]);
  run("git", ["-C", source, "add", "."]);
  run("git", [
    "-C",
    source,
    "-c",
    "user.name=Installer Test",
    "-c",
    "user.email=test@localhost",
    "commit",
    "-m",
    "Test fixture",
  ]);
  const env = {
    ...process.env,
    OBSICRAFT_REPOSITORY: source,
    OBSICRAFT_REF: "main",
    OBSICRAFT_INSTALL_DIR: install,
    OBSICRAFT_BIN_DIR: bin,
  };
  const installer = join(project, "install.sh");
  run("bash", ["-n", installer]);
  assert.match(run("bash", [installer, "--help"]), /Node.js/);
  // Failed fetch leaves no partial installation or launcher.
  assert.throws(() =>
    run("bash", [installer], { env: { ...env, OBSICRAFT_REF: "missing-ref" } }),
  );
  await assert.rejects(stat(install), { code: "ENOENT" });
  await assert.rejects(stat(join(bin, "obsicraft")), { code: "ENOENT" });
  const output = run("bash", [installer], { env });
  assert.match(output, /Obsicraft установлен/);
  assert.ok((await stat(join(install, "dist/index.html"))).isFile());
  await assert.rejects(stat(join(install, "node_modules")), { code: "ENOENT" });
  const launcher = join(bin, "obsicraft");
  assert.match(run(launcher, ["--help"]), /4173/);
  assert.throws(() => run(launcher, ["--port", "0"]));
  assert.throws(() => run(launcher, ["--unknown"]));
  const before = await readFile(launcher, "utf8");
  await writeFile(join(install, "keep.txt"), "do not overwrite");
  assert.throws(() => run("bash", [installer], { env }));
  assert.equal(await readFile(launcher, "utf8"), before);
  assert.equal(
    await readFile(join(install, "keep.txt"), "utf8"),
    "do not overwrite",
  );
  // Independently refuse to overwrite an existing launcher.
  const secondInstall = join(temp, "second-install");
  assert.throws(() =>
    run("bash", [installer], {
      env: { ...env, OBSICRAFT_INSTALL_DIR: secondInstall },
    }),
  );
  await assert.rejects(stat(secondInstall), { code: "ENOENT" });

  const probe = net.createServer();
  await new Promise((resolve) => probe.listen(0, "127.0.0.1", resolve));
  const port = probe.address().port;
  await new Promise((resolve) => probe.close(resolve));
  let logs = "";
  server = spawn(launcher, ["--port", String(port)], {
    stdio: ["ignore", "pipe", "pipe"],
  });
  server.stdout.on("data", (chunk) => (logs += chunk));
  server.stderr.on("data", (chunk) => (logs += chunk));
  for (let attempt = 0; !logs.includes("Obsicraft готов"); attempt++) {
    if (server.exitCode !== null || attempt > 100)
      throw new Error("Server did not start: " + logs);
    await new Promise((resolve) => setTimeout(resolve, 50));
  }
  const base = `http://127.0.0.1:${port}`;
  const html = await fetch(base);
  assert.equal(html.status, 200);
  const text = await html.text();
  assert.match(text, /Obsicraft/);
  assert.equal(html.headers.get("cache-control"), "no-cache");
  const asset = text.match(/src="([^"]+\.js)"/)[1];
  const js = await fetch(base + asset);
  assert.equal(js.status, 200);
  assert.match(js.headers.get("content-type"), /javascript/);
  const head = await fetch(base, { method: "HEAD" });
  assert.equal(head.status, 200);
  assert.equal(await head.text(), "");
  assert.equal(
    (await fetch(base + "/notes/test", { headers: { accept: "text/html" } }))
      .status,
    200,
  );
  assert.equal((await fetch(base + "/assets/missing.js")).status, 404);
  assert.equal((await fetch(base + "/server.mjs")).status, 404);
  assert.equal((await fetch(base, { method: "POST" })).status, 405);
  assert.equal((await fetch(base + "/%00")).status, 400);
  assert.equal((await fetch(base + "/..%2fserver.mjs")).status, 403);
  console.log(
    "PASS: installer syntax, real clone/install/build, missing ref rollback, non-overwrite, shell-safe paths, installed CLI, production HTTP server, static assets and traversal protection",
  );
} finally {
  if (server && server.exitCode === null) {
    const stopped = once(server, "exit");
    server.kill("SIGTERM");
    await stopped;
  }
  await rm(temp, { recursive: true, force: true });
}

/**
 * Runs the traced production bundle from an empty folder and searches with it,
 * with a dead BACKEND_URL. Catches files that tracing left out, which only
 * show up after deploying. Run after `npm run build`.
 */
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { cpSync, existsSync, mkdtempSync, readdirSync, rmSync, statSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

const bundle = path.join(import.meta.dirname, "..", ".next", "standalone");
const bytes = readdirSync(bundle, { recursive: true, withFileTypes: true })
  .filter((f) => f.isFile())
  .reduce((sum, f) => sum + statSync(path.join(f.parentPath, f.name)).size, 0);
const megabytes = Math.round(bytes / 1e6);
assert.ok(megabytes < 230, `bundle is ${megabytes} MB, and Vercel allows 250 MB per function`);

const dir = mkdtempSync(path.join(tmpdir(), "v2v-smoke-"));
cpSync(bundle, dir, { recursive: true, verbatimSymlinks: true });
const cwd = existsSync(path.join(dir, "ui")) ? path.join(dir, "ui") : dir;

const port = 8199;
const server = spawn(process.execPath, ["server.js"], {
  cwd,
  env: { ...process.env, PORT: String(port), BACKEND_URL: "http://127.0.0.1:9" },
  stdio: ["ignore", "ignore", "inherit"],
});
try {
  let res;
  for (let i = 0; i < 40 && !res; i++) {
    await new Promise((r) => setTimeout(r, 250));
    res = await fetch(`http://127.0.0.1:${port}/api/search`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ query: "calm and minimal" }),
    }).catch(() => null);
  }
  assert.ok(res, "server did not start");
  const body = await res.json();
  assert.equal(res.status, 200, JSON.stringify(body));
  assert.equal(body.engine, "local");
  assert.ok(body.results.length > 0);
  console.log(`smoke: ok, ${body.total} matches in ${body.latency_ms}ms on a cold start, ${megabytes} MB`);
} finally {
  server.kill();
  rmSync(dir, { recursive: true, force: true });
}

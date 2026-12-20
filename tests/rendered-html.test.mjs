import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";
import test from "node:test";
import { unstable_startWorker } from "wrangler";

const developmentPreviewMeta =
  /<meta(?=[^>]*\bname=["']codex-preview["'])(?=[^>]*\bcontent=["']development["'])[^>]*>/i;

// The built Worker imports `cloudflare:workers`, so it runs in the Workers
// runtime (via wrangler), not in Node. Run `npm run build` first.
test("renders archive metadata without development markers", { timeout: 120_000 }, async () => {
  const config = fileURLToPath(new URL("../dist/server/wrangler.json", import.meta.url));
  const worker = await unstable_startWorker({ config, dev: { server: { port: 0 }, inspector: false, logLevel: "error" } });
  try {
    const response = await worker.fetch("http://localhost/", { headers: { accept: "text/html" } });
    assert.equal(response.status, 200);
    assert.match(response.headers.get("content-type") ?? "", /^text\/html\b/i);
    assert.equal(response.headers.get("x-content-type-options"), "nosniff");
    assert.match(response.headers.get("content-security-policy") ?? "", /frame-ancestors 'none'/);
    const html = await response.text();
    assert.doesNotMatch(html, developmentPreviewMeta);
    assert.match(html, /Shelf/);
    assert.match(html, /manifest.webmanifest/);
  } finally {
    await worker.dispose();
  }
});

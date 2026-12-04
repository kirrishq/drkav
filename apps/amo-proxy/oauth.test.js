import assert from "node:assert/strict";
import { readFile as readSource } from "node:fs/promises";
import { test } from "node:test";
import vm from "node:vm";

const source = (await readSource(new URL("./server.js", import.meta.url), "utf8"))
  .replace(/^import .*;\n/gm, "").split("async function findContact")[0];

function harness({ expired = true, rejectRefresh = false, rejectApi = false, incomplete = false } = {}) {
  let saved = { subdomain: "example", client_id: "test", client_secret: "test-secret",
    redirect_uri: "https://example.invalid", refresh_token: "refresh-old", access_token: "old",
    timeOut: expired ? 1 : Math.floor(Date.now() / 1000) + 3600 };
  let refreshes = 0;
  let requests = 0;
  let writes = 0;
  let temporary;
  const context = vm.createContext({ process: { env: {} }, Date, Number, JSON, Error,
    AbortSignal, Response, URLSearchParams, Buffer,
    readFile: async () => JSON.stringify(saved),
    writeFile: async (_path, data) => { temporary = JSON.parse(data); writes++; },
    rename: async () => { saved = temporary; },
    fetch: async (url) => {
      if (url.includes("/oauth2/")) {
        refreshes++;
        await new Promise(resolve => setTimeout(resolve, 10));
        return Response.json(rejectRefresh ? { error: "revoked" } : incomplete ? {} : {
          access_token: "new", refresh_token: "refresh-new", expires_in: 3600
        }, { status: rejectRefresh ? 401 : 200 });
      }
      requests++;
      return Response.json({ ok: true }, { status: rejectApi ? 401 : 200 });
    }
  });
  vm.runInContext(source + "\nglobalThis.api = { getAuth, amoRequest };", context);
  return { api: context.api, stats: () => ({ refreshes, requests, writes, saved }) };
}

test("parallel expiry refreshes once and persists the new pair", async () => {
  const h = harness();
  const results = await Promise.all(Array.from({ length: 20 }, () => h.api.getAuth()));
  assert(results.every(auth => auth.access_token === "new"));
  assert.equal(h.stats().refreshes, 1);
  assert.equal(h.stats().writes, 1);
  assert.equal(h.stats().saved.refresh_token, "refresh-new");
});

test("parallel late 401 responses reuse the refreshed pair", async () => {
  const h = harness({ expired: false });
  await Promise.all(Array.from({ length: 20 }, () => h.api.getAuth("old")));
  await h.api.getAuth("old");
  assert.equal(h.stats().refreshes, 1);
});

test("API 401 retries once only", async () => {
  const h = harness({ expired: false, rejectApi: true });
  const auth = await h.api.getAuth();
  await assert.rejects(h.api.amoRequest(auth, "/account"), /API 401/);
  assert.equal(h.stats().requests, 2);
  assert.equal(h.stats().refreshes, 1);
});

test("failed or incomplete refresh preserves the existing file and releases the slot", async () => {
  for (const options of [{ rejectRefresh: true }, { incomplete: true }]) {
    const h = harness(options);
    await assert.rejects(h.api.getAuth());
    await assert.rejects(h.api.getAuth());
    assert.equal(h.stats().writes, 0);
    assert.equal(h.stats().refreshes, 2);
    assert.equal(h.stats().saved.refresh_token, "refresh-old");
  }
});

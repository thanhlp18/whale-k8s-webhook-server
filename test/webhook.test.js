const test = require("node:test");
const assert = require("node:assert/strict");
const { createApp } = require("../src/app");
const { loadConfig } = require("../src/config");

const SECRET = "n".repeat(48);
const OLD = "o".repeat(48);
const silent = { log() {}, warn() {}, error() {} };

const start = (env, restartDeployment) =>
  new Promise((resolve) => {
    const config = loadConfig({ WEBHOOK_SECRET: SECRET, ...env });
    const server = createApp({ config, restartDeployment, log: silent }).listen(0, "127.0.0.1", () =>
      resolve({ server, url: `http://127.0.0.1:${server.address().port}` })
    );
  });

const post = (url, { secret, body, raw }) =>
  fetch(`${url}/webhook`, {
    method: "POST",
    headers: { "content-type": "application/json", ...(secret ? { "x-webhook-signature": secret } : {}) },
    body: raw !== undefined ? raw : JSON.stringify(body),
  });

const inputs = (namespace, deployment) => ({ ref: "development", inputs: { namespace, deployment } });

test("end to end over HTTP", async (t) => {
  const calls = [];
  const restart = async (d, ns) => { calls.push([d, ns]); return "restarted"; };
  const { server, url } = await start({ WEBHOOK_SECRET_OLD: OLD }, restart);
  t.after(() => server.close());

  await t.test("health check", async () => {
    const res = await fetch(url);
    assert.equal(res.status, 200);
    assert.equal(res.headers.get("x-powered-by"), null);
  });

  await t.test("valid secret + allowlisted target restarts", async () => {
    const res = await post(url, { secret: SECRET, body: inputs("development", "vsdp-admin") });
    assert.equal(res.status, 200);
    assert.deepEqual(calls.pop(), ["vsdp-admin", "development"]);
  });

  await t.test("old secret still works during overlap", async () => {
    const res = await post(url, { secret: OLD, body: inputs("production", "vsdp-api") });
    assert.equal(res.status, 200);
    assert.deepEqual(calls.pop(), ["vsdp-api", "production"]);
  });

  await t.test("missing / wrong / wrong-length secret is 401 and runs nothing", async () => {
    for (const secret of [undefined, "x".repeat(48), "short", SECRET + "x"]) {
      const res = await post(url, { secret, body: inputs("development", "vsdp-admin") });
      assert.equal(res.status, 401);
    }
    assert.equal(calls.length, 0);
  });

  await t.test("injection attempts are 400 and run nothing", async () => {
    for (const d of ["x; rm -rf /", "$(id)", "vsdp-admin\nid", "`id`"]) {
      const res = await post(url, { secret: SECRET, body: inputs("development", d) });
      assert.equal(res.status, 400, JSON.stringify(d));
    }
    assert.equal(calls.length, 0);
  });

  await t.test("missing inputs are 400 (no default target any more)", async () => {
    const res = await post(url, { secret: SECRET, body: {} });
    assert.equal(res.status, 400);
    assert.equal(calls.length, 0);
  });

  await t.test("non-allowlisted target is 403", async () => {
    const res = await post(url, { secret: SECRET, body: inputs("kube-system", "coredns") });
    assert.equal(res.status, 403);
    assert.equal(calls.length, 0);
  });

  await t.test("malformed JSON is 400 without a stack trace", async () => {
    const res = await post(url, { secret: SECRET, raw: "{not json" });
    assert.equal(res.status, 400);
    assert.doesNotMatch(await res.text(), /at |SyntaxError/);
  });
});

test("old secret is rejected once WEBHOOK_SECRET_OLD is removed", async (t) => {
  const { server, url } = await start({}, async () => "ok");
  t.after(() => server.close());
  const res = await post(url, { secret: OLD, body: inputs("development", "vsdp-admin") });
  assert.equal(res.status, 401);
});

test("kubectl failure is a 500 without details", async (t) => {
  const { server, url } = await start({}, async () => { throw new Error("secret internal detail"); });
  t.after(() => server.close());
  const res = await post(url, { secret: SECRET, body: inputs("development", "vsdp-admin") });
  assert.equal(res.status, 500);
  assert.doesNotMatch(await res.text(), /internal detail/);
});

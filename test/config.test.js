const test = require("node:test");
const assert = require("node:assert/strict");
const { loadConfig, validateConfig, DEFAULT_ALLOWED_TARGETS } = require("../src/config");

const GOOD = "s".repeat(40);

test("reads secrets from the environment", () => {
  const c = loadConfig({ WEBHOOK_SECRET: GOOD, WEBHOOK_SECRET_OLD: "o".repeat(40), PORT: "3001" });
  assert.equal(c.webhookSecret, GOOD);
  assert.equal(c.webhookSecretOld, "o".repeat(40));
  assert.equal(c.port, 3001);
  assert.deepEqual(validateConfig(c), []);
});

test("refuses to start without a strong secret", () => {
  assert.equal(validateConfig(loadConfig({})).length, 1);
  assert.equal(validateConfig(loadConfig({ WEBHOOK_SECRET: "short" })).length, 1);
  assert.equal(validateConfig(loadConfig({ WEBHOOK_SECRET: GOOD, WEBHOOK_SECRET_OLD: "short" })).length, 1);
});

test("uses the default allowlist unless ALLOWED_TARGETS is set", () => {
  assert.deepEqual([...loadConfig({}).allowedTargets], [...DEFAULT_ALLOWED_TARGETS]);
  const c = loadConfig({ ALLOWED_TARGETS: " development/a , mdp/b ,," });
  assert.deepEqual([...c.allowedTargets], ["development/a", "mdp/b"]);
});

test("ignores the legacy GITHUB_SECRET variable", () => {
  const c = loadConfig({ GITHUB_SECRET: GOOD });
  assert.equal(c.webhookSecret, "");
});

const test = require("node:test");
const assert = require("node:assert/strict");
const { restartDeployment, rolloutRestartArgs } = require("../src/services/kubernetes");

test("builds the exact kubectl argv", () => {
  assert.deepEqual(rolloutRestartArgs("vsdp-admin", "development"), [
    "rollout", "restart", "deployment", "vsdp-admin", "-n", "development",
  ]);
});

test("runs kubectl through execFile with argv and no shell", async () => {
  const calls = [];
  const fakeRun = (file, args, options, cb) => {
    calls.push({ file, args, options });
    cb(null, "deployment.apps/vsdp-admin restarted\n", "");
  };
  const out = await restartDeployment("vsdp-admin", "development", fakeRun);
  assert.equal(out, "deployment.apps/vsdp-admin restarted");
  assert.equal(calls.length, 1);
  assert.equal(calls[0].file, "kubectl");
  assert.deepEqual(calls[0].args, ["rollout", "restart", "deployment", "vsdp-admin", "-n", "development"]);
  assert.equal(calls[0].options.shell, false);
  assert.ok(calls[0].options.timeout > 0);
});

test("rejects with kubectl stderr on failure", async () => {
  const fakeRun = (file, args, options, cb) => cb(new Error("exit 1"), "", "not found\n");
  await assert.rejects(restartDeployment("x", "y", fakeRun), /not found/);
});

test("a hostile name stays one argv element (never reaches a shell)", async () => {
  // The route validates names first; this proves the service itself never builds a shell string.
  let seen;
  const fakeRun = (file, args, options, cb) => { seen = args; cb(null, "", ""); };
  await restartDeployment("x; rm -rf /", "$(id)", fakeRun);
  assert.deepEqual(seen, ["rollout", "restart", "deployment", "x; rm -rf /", "-n", "$(id)"]);
});

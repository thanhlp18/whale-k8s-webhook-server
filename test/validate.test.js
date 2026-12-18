const test = require("node:test");
const assert = require("node:assert/strict");
const { isValidName, checkTarget } = require("../src/utils/validate");

const ALLOWED = ["development/vsdp-admin", "mdp/mdp-api"];

test("accepts allowlisted targets", () => {
  assert.deepEqual(checkTarget("development", "vsdp-admin", ALLOWED), { ok: true });
  assert.deepEqual(checkTarget("mdp", "mdp-api", ALLOWED), { ok: true });
});

test("rejects valid names that are not allowlisted with 403", () => {
  assert.equal(checkTarget("kube-system", "coredns", ALLOWED).status, 403);
  assert.equal(checkTarget("manager", "github-webhook", ALLOWED).status, 403);
  assert.equal(checkTarget("mdp", "vsdp-admin", ALLOWED).status, 403);
});

const INJECTIONS = [
  "x; rm -rf /",
  "$(id)",
  "`id`",
  "vsdp-admin\nid",
  "vsdp-admin\r\n",
  "vsdp-admin && id",
  "vsdp-admin|id",
  "vsdp-admin -n kube-system",
  "--all",
  "-n",
  "../etc",
  "Vsdp-Admin",
  "vsdp.admin",
  "vsdp-admin ",
  " vsdp-admin",
  "-vsdp",
  "vsdp-",
  "",
  "a".repeat(64),
];

test("rejects injection attempts and malformed names with 400", () => {
  for (const bad of INJECTIONS) {
    assert.equal(isValidName(bad), false, `name ${JSON.stringify(bad)}`);
    assert.equal(checkTarget("development", bad, ALLOWED).status, 400, `deployment ${JSON.stringify(bad)}`);
    assert.equal(checkTarget(bad, "vsdp-admin", ALLOWED).status, 400, `namespace ${JSON.stringify(bad)}`);
  }
});

test("rejects non-string values", () => {
  for (const bad of [undefined, null, 1, ["vsdp-admin"], { a: 1 }]) {
    assert.equal(isValidName(bad), false);
    assert.equal(checkTarget("development", bad, ALLOWED).status, 400);
  }
});

test("an allowlist entry cannot be matched by splitting differently", () => {
  // "development/vsdp-admin" must not be reachable as namespace "development/vsdp" etc.
  assert.equal(checkTarget("development/vsdp", "admin", ALLOWED).status, 400);
});

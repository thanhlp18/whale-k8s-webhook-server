const test = require("node:test");
const assert = require("node:assert/strict");
const { verifySignature } = require("../src/utils/github");

const SECRET = "a".repeat(48);
const OLD = "b".repeat(48);
const req = (value) => ({ headers: value === undefined ? {} : { "x-webhook-signature": value } });

test("accepts the current secret", () => {
  assert.equal(verifySignature(req(SECRET), [SECRET]), true);
});

test("accepts the old secret during rotation", () => {
  assert.equal(verifySignature(req(OLD), [SECRET, OLD]), true);
  assert.equal(verifySignature(req(SECRET), [SECRET, OLD]), true);
});

test("rejects the old secret once it is removed", () => {
  assert.equal(verifySignature(req(OLD), [SECRET]), false);
});

test("rejects a wrong secret of the same length", () => {
  assert.equal(verifySignature(req("c".repeat(48)), [SECRET]), false);
});

test("rejects wrong-length values without throwing", () => {
  assert.equal(verifySignature(req("a"), [SECRET]), false);
  assert.equal(verifySignature(req(SECRET + "a"), [SECRET]), false);
  assert.equal(verifySignature(req(SECRET.slice(0, -1)), [SECRET]), false);
});

test("rejects a missing or empty header", () => {
  assert.equal(verifySignature(req(undefined), [SECRET]), false);
  assert.equal(verifySignature(req(""), [SECRET]), false);
});

test("rejects a non-string header (duplicated header array)", () => {
  assert.equal(verifySignature(req([SECRET, SECRET]), [SECRET]), false);
});

test("never matches when no secret is configured", () => {
  assert.equal(verifySignature(req(""), [""]), false);
  assert.equal(verifySignature(req("x"), []), false);
});

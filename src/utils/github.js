const crypto = require("crypto");

const SIGNATURE_HEADER = "x-webhook-signature";

// Hash both sides first so timingSafeEqual always compares equal-length buffers and
// the comparison time does not depend on how long or how correct the guess is.
const digest = (value) => crypto.createHash("sha256").update(value, "utf8").digest();

const safeEqual = (provided, expected) => {
  if (!expected) return false;
  return crypto.timingSafeEqual(digest(provided), digest(expected));
};

// True when the request carries one of the accepted secrets. Every accepted secret is
// compared, so timing does not reveal which one matched.
const verifySignature = (req, secrets) => {
  const provided = req.headers[SIGNATURE_HEADER];
  if (typeof provided !== "string" || provided.length === 0) return false;
  return secrets.reduce((matched, secret) => safeEqual(provided, secret) || matched, false);
};

module.exports = { verifySignature, SIGNATURE_HEADER };

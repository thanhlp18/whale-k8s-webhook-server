const dotenv = require("dotenv");

dotenv.config();

const MIN_SECRET_LENGTH = 32;

// namespace/deployment pairs CI is allowed to restart. Override with ALLOWED_TARGETS
// (comma-separated "namespace/deployment") without rebuilding the image.
// Callers as of 2026-12-18: vsdp-admin, vsdp-api, vsdp-applicant (development + production),
// VSDP-Guideline (vsdp-docs, development + production), mdp-* (mdp), viethope-approvals.
const DEFAULT_ALLOWED_TARGETS = Object.freeze([
  "development/vsdp-admin",
  "development/vsdp-api",
  "development/vsdp-applicant",
  "development/vsdp-docs",
  "production/vsdp-admin",
  "production/vsdp-api",
  "production/vsdp-applicant",
  "production/vsdp-docs",
  "mdp/mdp-api",
  "mdp/mdp-dashboard",
  "mdp/mdp-students",
  "approvals/viethope-approvals",
]);

const parseTargets = (raw) =>
  raw
    .split(",")
    .map((entry) => entry.trim())
    .filter((entry) => entry.length > 0);

const loadConfig = (env = process.env) => {
  const allowedTargets =
    env.ALLOWED_TARGETS && env.ALLOWED_TARGETS.trim()
      ? parseTargets(env.ALLOWED_TARGETS)
      : [...DEFAULT_ALLOWED_TARGETS];

  return Object.freeze({
    port: Number(env.PORT) || 3000,
    webhookSecret: env.WEBHOOK_SECRET || "",
    // Accepted alongside WEBHOOK_SECRET only while callers move to a rotated secret.
    webhookSecretOld: env.WEBHOOK_SECRET_OLD || "",
    allowedTargets: Object.freeze(allowedTargets),
  });
};

// Returns a list of problems; an empty list means the server may start.
const validateConfig = (config) => {
  const problems = [];
  if (config.webhookSecret.length < MIN_SECRET_LENGTH) {
    problems.push(`WEBHOOK_SECRET must be set and at least ${MIN_SECRET_LENGTH} characters`);
  }
  if (config.webhookSecretOld && config.webhookSecretOld.length < MIN_SECRET_LENGTH) {
    problems.push(`WEBHOOK_SECRET_OLD, when set, must be at least ${MIN_SECRET_LENGTH} characters`);
  }
  if (config.allowedTargets.length === 0) {
    problems.push("ALLOWED_TARGETS must list at least one namespace/deployment");
  }
  return problems;
};

module.exports = { loadConfig, validateConfig, DEFAULT_ALLOWED_TARGETS, MIN_SECRET_LENGTH };

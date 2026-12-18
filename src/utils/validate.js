// RFC 1123 label: what Kubernetes accepts for namespace names (and, here, deployment names).
const K8S_NAME = /^[a-z0-9]([-a-z0-9]{0,61}[a-z0-9])?$/;

const isValidName = (value) => typeof value === "string" && K8S_NAME.test(value);

// Returns { ok: true } or { ok: false, status, reason }.
const checkTarget = (namespace, deployment, allowedTargets) => {
  if (!isValidName(namespace) || !isValidName(deployment)) {
    return { ok: false, status: 400, reason: "invalid namespace or deployment name" };
  }
  if (!allowedTargets.includes(`${namespace}/${deployment}`)) {
    return { ok: false, status: 403, reason: "target not allowed" };
  }
  return { ok: true };
};

module.exports = { isValidName, checkTarget, K8S_NAME };

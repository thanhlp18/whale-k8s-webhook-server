const express = require("express");
const { verifySignature } = require("../utils/github");
const { checkTarget } = require("../utils/validate");
const { restartDeployment: defaultRestart } = require("../services/kubernetes");

const createWebhookRouter = ({ config, restartDeployment = defaultRestart, log = console }) => {
  const router = express.Router();
  const secrets = [config.webhookSecret, config.webhookSecretOld].filter(Boolean);

  router.post("/", async (req, res) => {
    if (!verifySignature(req, secrets)) {
      log.warn("Rejected webhook: invalid signature");
      return res.status(401).send("Invalid signature");
    }

    const inputs = (req.body && req.body.inputs) || {};
    const { deployment, namespace } = inputs;
    const target = checkTarget(namespace, deployment, config.allowedTargets);
    if (!target.ok) {
      // JSON.stringify keeps attacker-controlled text on one log line.
      log.warn(`Rejected webhook: ${target.reason} (${JSON.stringify(namespace)}/${JSON.stringify(deployment)})`);
      return res.status(target.status).send(target.reason);
    }

    log.log(`Deployment: ${deployment}, Namespace: ${namespace}`);
    try {
      const output = await restartDeployment(deployment, namespace);
      log.log(`Rollout triggered for ${deployment} in ${namespace}: ${output}`);
      return res.status(200).send(`Rollout triggered for ${deployment} in ${namespace}`);
    } catch (error) {
      log.error(`Rollout failed for ${deployment} in ${namespace}: ${error.message}`);
      return res.status(500).send("Failed to trigger rollout");
    }
  });

  return router;
};

module.exports = { createWebhookRouter };

const { execFile } = require("child_process");

const KUBECTL_TIMEOUT_MS = 30000;

// argv only, never a shell: names are passed to kubectl as separate arguments.
const rolloutRestartArgs = (deploymentName, namespace) => [
  "rollout",
  "restart",
  "deployment",
  deploymentName,
  "-n",
  namespace,
];

const restartDeployment = (deploymentName, namespace, run = execFile) =>
  new Promise((resolve, reject) => {
    run(
      "kubectl",
      rolloutRestartArgs(deploymentName, namespace),
      { timeout: KUBECTL_TIMEOUT_MS, shell: false },
      (error, stdout, stderr) => {
        if (error) {
          reject(new Error(String(stderr || error.message).trim()));
          return;
        }
        resolve(String(stdout).trim());
      }
    );
  });

module.exports = { restartDeployment, rolloutRestartArgs };

const { loadConfig, validateConfig } = require("./config");
const { createApp } = require("./app");

const config = loadConfig();
const problems = validateConfig(config);
if (problems.length > 0) {
  problems.forEach((problem) => console.error(`Config error: ${problem}`));
  process.exit(1);
}

createApp({ config }).listen(config.port, () => {
  console.log(
    `Server is running on port ${config.port}; ` +
      `${config.allowedTargets.length} allowed targets; ` +
      `old secret ${config.webhookSecretOld ? "accepted" : "not set"}`
  );
});

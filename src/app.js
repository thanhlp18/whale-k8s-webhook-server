const express = require("express");
const { createWebhookRouter } = require("./routes/webhook");

const createApp = (options) => {
  const app = express();
  app.disable("x-powered-by");
  app.use(express.json({ limit: "16kb" }));
  app.use("/webhook", createWebhookRouter(options));

  app.get("/", (req, res) => {
    res.send("Webhook server is running");
  });

  // Malformed JSON and other errors: reply without a stack trace.
  // eslint-disable-next-line no-unused-vars
  app.use((err, req, res, next) => {
    res.status(err.status && err.status < 500 ? err.status : 500).send("Bad request");
  });

  return app;
};

module.exports = { createApp };

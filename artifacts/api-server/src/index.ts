import app from "./app";
import { logger } from "./lib/logger";

if (!process.env["ANTHROPIC_API_KEY"]) {
  logger.warn("ANTHROPIC_API_KEY is not set — AI sentence starters will use fallback mode");
}

const port = parseInt(process.env["PORT"] || "3000", 10);

if (Number.isNaN(port) || port <= 0) {
  throw new Error(`Invalid PORT value: "${process.env["PORT"]}"`);
}

const server = app.listen(port, "0.0.0.0", () => {
  logger.info({ port, host: "0.0.0.0" }, "Server started");
});

server.on("error", (err) => {
  logger.error({ err }, "Error starting server");
  process.exit(1);
});

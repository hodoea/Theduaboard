import app from "./app";
import { logger } from "./lib/logger";

if (!process.env["ANTHROPIC_API_KEY"]) {
  logger.warn("ANTHROPIC_API_KEY is not set — AI sentence starters will use fallback mode");
}

const port = parseInt(process.env["PORT"] || "3000", 10);

if (Number.isNaN(port) || port <= 0) {
  throw new Error(`Invalid PORT value: "${process.env["PORT"]}"`);
}

app.listen(port, (err) => {
  if (err) {
    logger.error({ err }, "Error listening on port");
    process.exit(1);
  }

  logger.info({ port }, "Server started");
});

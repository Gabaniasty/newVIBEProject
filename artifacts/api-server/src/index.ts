import app from "./app";
import { logger } from "./lib/logger";
import { seedMissions } from "./lib/seedMissions.js";
import { seedStore, seedEvents } from "./lib/seedStore.js";
import { seedAdmin } from "./lib/seedAdmin.js";
import { resetWeeklyXpForAllUsers } from "./lib/xp.js";
import { distributeEndedEvents } from "./routes/events.js";

const rawPort = process.env["PORT"];

if (!rawPort) {
  throw new Error(
    "PORT environment variable is required but was not provided.",
  );
}

const port = Number(rawPort);

if (Number.isNaN(port) || port <= 0) {
  throw new Error(`Invalid PORT value: "${rawPort}"`);
}

seedMissions().catch((err) => logger.error({ err }, "Failed to seed missions"));
seedStore().catch((err) => logger.error({ err }, "Failed to seed store items"));
seedEvents().catch((err) => logger.error({ err }, "Failed to seed events"));
seedAdmin().catch((err) => logger.error({ err }, "Failed to seed admin"));
resetWeeklyXpForAllUsers().catch((err) => logger.error({ err }, "Failed to reset weekly XP"));

setInterval(
  () => resetWeeklyXpForAllUsers().catch((err) => logger.error({ err }, "Weekly XP reset interval failed")),
  60 * 60 * 1000,
);

distributeEndedEvents().catch((err) => logger.error({ err }, "Failed to distribute event rewards on startup"));
setInterval(
  () => distributeEndedEvents().catch((err) => logger.error({ err }, "Event reward distribution failed")),
  60 * 60 * 1000,
);

app.listen(port, (err) => {
  if (err) {
    logger.error({ err }, "Error listening on port");
    process.exit(1);
  }

  logger.info({ port }, "Server listening");
});

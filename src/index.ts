import "dotenv/config";
import cron, { ScheduledTask } from "node-cron";
import { handleCommand } from "./lib/commands";
import { sendDailyReminders } from "./lib/reminders";
import { getUpdates, sendTelegramMessage, TelegramUpdate } from "./lib/telegram";

const REMINDER_CRON = process.env.REMINDER_CRON ?? "0 9 * * *";
const REMINDER_TIMEZONE = process.env.REMINDER_TIMEZONE ?? "UTC";

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function handleUpdate(update: TelegramUpdate): Promise<void> {
  const message = update.message;
  if (!message?.text?.startsWith("/")) return;

  const chatId = String(message.chat.id);
  try {
    const reply = await handleCommand(message.text);
    if (reply) await sendTelegramMessage(chatId, reply);
  } catch (err) {
    const errMessage = err instanceof Error ? err.message : "Unknown error";
    console.error("Command handling failed:", err);
    await sendTelegramMessage(chatId, `⚠️ ${errMessage}`);
  }
}

async function pollTelegram(shouldRun: () => boolean): Promise<void> {
  let offset = 0;

  while (shouldRun()) {
    let updates: TelegramUpdate[];
    try {
      updates = await getUpdates(offset, 30);
    } catch (err) {
      console.error("getUpdates failed, retrying in 5s:", err);
      await sleep(5000);
      continue;
    }

    for (const update of updates) {
      offset = update.update_id + 1;
      await handleUpdate(update);
    }
  }
}

function scheduleReminders(): ScheduledTask {
  const task = cron.schedule(
    REMINDER_CRON,
    async () => {
      try {
        const count = await sendDailyReminders();
        console.log(`Sent ${count} reminder(s).`);
      } catch (err) {
        console.error("Failed to send daily reminders:", err);
      }
    },
    { timezone: REMINDER_TIMEZONE },
  );
  console.log(`Daily reminders scheduled: "${REMINDER_CRON}" (${REMINDER_TIMEZONE})`);
  return task;
}

async function main() {
  let running = true;
  const reminderTask = scheduleReminders();

  const stop = () => {
    if (!running) return;
    running = false;
    console.log("Shutting down...");
    reminderTask.stop(); // clears node-cron's internal timer so the event loop can drain
  };
  process.on("SIGINT", stop);
  process.on("SIGTERM", stop);

  console.log("Bot is polling Telegram for updates...");
  await pollTelegram(() => running);
}

main().catch((err) => {
  console.error("Fatal error:", err);
  process.exit(1);
});

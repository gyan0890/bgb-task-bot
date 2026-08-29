import { listActiveTasks, touchLastReminded } from "./tasks";
import { escapeHtml, getGroupChatId, sendTelegramMessage } from "./telegram";

export async function sendDailyReminders(): Promise<number> {
  const tasks = await listActiveTasks();
  const chatId = getGroupChatId();
  const today = new Date(new Date().toDateString());

  for (const task of tasks) {
    const overdue = new Date(task.deadline) < today;
    const text = `⏰ Reminder: <b>${escapeHtml(task.task_name)}</b> (#${task.id})\nOwner: @${escapeHtml(
      task.owner_username,
    )}\nDeadline: ${task.deadline}${overdue ? " (overdue)" : ""}\nStatus: ${escapeHtml(task.status)}`;

    await sendTelegramMessage(chatId, text);
    await touchLastReminded(task.id);
  }

  return tasks.length;
}

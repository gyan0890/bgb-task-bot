import { createTask, getTask, listActiveTasks, markDone, updateStatus } from "./tasks";
import { normalizeStatus, normalizeUsername, STATUS_OPTIONS } from "./types";
import { escapeHtml } from "./telegram";

const HELP_TEXT = `<b>Task bot commands</b>
/newtask Task name | @owner | YYYY-MM-DD — create a task (starts as "Yet to start")
/status &lt;id&gt; &lt;new status&gt; — update status (${STATUS_OPTIONS.filter((s) => s !== "Done").join(", ")})
/done &lt;id&gt; &lt;what was done&gt; — mark a task Done and record what was done
/list — show all open (not Done/Cancelled) tasks
/help — show this message`;

export async function handleCommand(text: string): Promise<string> {
  const [rawCommand] = text.trim().split(/\s+/);
  const command = rawCommand.split("@")[0].toLowerCase(); // strip "@botname" suffix
  const remainder = text.slice(rawCommand.length).trim();

  switch (command) {
    case "/start":
    case "/help":
      return HELP_TEXT;

    case "/newtask":
      return handleNewTask(remainder);

    case "/status":
      return handleStatus(remainder);

    case "/done":
      return handleDone(remainder);

    case "/list":
    case "/tasks":
      return handleList();

    default:
      return "";
  }
}

async function handleNewTask(remainder: string): Promise<string> {
  const parts = remainder.split("|").map((p) => p.trim());
  if (parts.length !== 3 || parts.some((p) => !p)) {
    return "Usage: <code>/newtask Task name | @owner | YYYY-MM-DD</code>";
  }
  const [taskName, ownerRaw, deadline] = parts;

  if (!/^\d{4}-\d{2}-\d{2}$/.test(deadline)) {
    return "Deadline must be in YYYY-MM-DD format.";
  }

  const task = await createTask({
    task_name: taskName,
    owner_username: normalizeUsername(ownerRaw),
    deadline,
  });

  return `✅ Created task #${task.id}: <b>${escapeHtml(task.task_name)}</b> for @${escapeHtml(
    task.owner_username,
  )}, due ${task.deadline}.`;
}

async function handleStatus(remainder: string): Promise<string> {
  const [idRaw, ...statusParts] = remainder.split(/\s+/);
  const id = Number(idRaw);
  const statusInput = statusParts.join(" ");

  if (!id || !statusInput) {
    return "Usage: <code>/status &lt;id&gt; &lt;new status&gt;</code>";
  }

  const status = normalizeStatus(statusInput);
  if (!status) {
    return `Status must be one of: ${STATUS_OPTIONS.join(", ")}`;
  }
  if (status === "Done") {
    return "Use <code>/done &lt;id&gt; &lt;what was done&gt;</code> to mark a task Done.";
  }

  const task = await getTask(id);
  if (!task) return `No task with id #${id}.`;

  const updated = await updateStatus(id, status);
  return `Task #${updated.id} status set to <b>${escapeHtml(updated.status)}</b>.`;
}

async function handleDone(remainder: string): Promise<string> {
  const [idRaw, ...noteParts] = remainder.split(/\s+/);
  const id = Number(idRaw);
  const note = noteParts.join(" ").trim();

  if (!id || !note) {
    return "Usage: <code>/done &lt;id&gt; &lt;what was done&gt;</code> — the note is required.";
  }

  const task = await getTask(id);
  if (!task) return `No task with id #${id}.`;

  const updated = await markDone(id, note);
  return `🎉 Task #${updated.id} (<b>${escapeHtml(updated.task_name)}</b>) marked Done. Reminders stopped.`;
}

async function handleList(): Promise<string> {
  const tasks = await listActiveTasks();

  if (tasks.length === 0) return "No open tasks. 🎉";

  const lines = tasks.map(
    (t) =>
      `#${t.id} <b>${escapeHtml(t.task_name)}</b> — @${escapeHtml(t.owner_username)} — due ${t.deadline} — ${escapeHtml(
        t.status,
      )}`,
  );
  return lines.join("\n");
}

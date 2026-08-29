const TELEGRAM_API = "https://api.telegram.org";

function getBotToken(): string {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  if (!token) throw new Error("Missing TELEGRAM_BOT_TOKEN env var");
  return token;
}

export function getGroupChatId(): string {
  const chatId = process.env.TELEGRAM_GROUP_CHAT_ID;
  if (!chatId) throw new Error("Missing TELEGRAM_GROUP_CHAT_ID env var");
  return chatId;
}

export async function sendTelegramMessage(chatId: string, text: string): Promise<void> {
  const res = await fetch(`${TELEGRAM_API}/bot${getBotToken()}/sendMessage`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      chat_id: chatId,
      text,
      parse_mode: "HTML",
      disable_web_page_preview: true,
    }),
  });

  if (!res.ok) {
    const body = await res.text();
    throw new Error(`Telegram sendMessage failed: ${res.status} ${body}`);
  }
}

// Minimal shape of the fields we actually read from a Telegram update.
export interface TelegramUpdate {
  update_id: number;
  message?: {
    message_id: number;
    chat: { id: number };
    text?: string;
    from?: { username?: string };
  };
}

// Long-polls Telegram for new updates, starting after `offset`. Blocks up to
// `timeoutSeconds` server-side if there's nothing new — this is what makes
// polling cheap enough to run in a loop instead of hammering the API.
export async function getUpdates(offset: number, timeoutSeconds = 30): Promise<TelegramUpdate[]> {
  const res = await fetch(`${TELEGRAM_API}/bot${getBotToken()}/getUpdates`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ offset, timeout: timeoutSeconds }),
  });

  if (!res.ok) {
    const body = await res.text();
    throw new Error(`Telegram getUpdates failed: ${res.status} ${body}`);
  }

  const data = (await res.json()) as { ok: boolean; result: TelegramUpdate[] };
  return data.result;
}

export function escapeHtml(input: string): string {
  return input
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

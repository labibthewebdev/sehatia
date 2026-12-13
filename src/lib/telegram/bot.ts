const TELEGRAM_API_BASE = "https://api.telegram.org";

function getBotToken(): string | null {
  return process.env.TELEGRAM_BOT_TOKEN || null;
}

export async function sendTelegramMessage(
  chatId: number | string,
  text: string,
  parseMode: "HTML" | "Markdown" = "HTML"
) {
  const token = getBotToken();
  if (!token) {
    console.error("TELEGRAM_BOT_TOKEN belum diatur");
    return null;
  }

  const res = await fetch(`${TELEGRAM_API_BASE}/bot${token}/sendMessage`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      chat_id: chatId,
      text,
      parse_mode: parseMode,
    }),
  });

  const data = await res.json().catch(() => null);
  if (!res.ok || !data?.ok) {
    console.error("Gagal kirim pesan Telegram:", {
      httpStatus: res.status,
      chatId,
      data,
    });
  }
  return data;
}

export async function sendTelegramChatAction(
  chatId: number | string,
  action: "typing" | "upload_photo" = "typing"
) {
  const token = getBotToken();
  if (!token) return;

  await fetch(`${TELEGRAM_API_BASE}/bot${token}/sendChatAction`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ chat_id: chatId, action }),
  }).catch(() => null);
}

export async function downloadTelegramFileAsBase64(
  fileId: string,
  fallbackMimeType: string
): Promise<{ base64: string; mimeType: string } | null> {
  const token = getBotToken();
  if (!token) return null;

  try {
    const fileRes = await fetch(
      `${TELEGRAM_API_BASE}/bot${token}/getFile?file_id=${encodeURIComponent(fileId)}`
    );
    const fileJson = await fileRes.json();
    const filePath = fileJson?.result?.file_path as string | undefined;
    if (!fileRes.ok || !fileJson?.ok || !filePath) {
      return null;
    }

    const downloadRes = await fetch(
      `${TELEGRAM_API_BASE}/file/bot${token}/${filePath}`
    );
    if (!downloadRes.ok) return null;

    const rawMime = downloadRes.headers.get("content-type") || "";
    const cleanMime = rawMime.split(";")[0].trim().toLowerCase();
    const isSpecificMime =
      cleanMime && cleanMime !== "application/octet-stream";

    const arrayBuffer = await downloadRes.arrayBuffer();
    const base64 = Buffer.from(arrayBuffer).toString("base64");

    return {
      base64,
      mimeType: isSpecificMime ? cleanMime : fallbackMimeType,
    };
  } catch (error) {
    console.error("Gagal mengunduh file dari Telegram:", error);
    return null;
  }
}

export function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

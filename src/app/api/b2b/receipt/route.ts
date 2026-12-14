import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/auth/session";
import { getJakartaDateString } from "@/lib/utils/date";
import { analyzeReceiptOrCashflow } from "@/lib/ai/b2b";
import { getOrCreateBusiness, saveTransactionSafe } from "@/lib/b2b/store";

const MAX_FILE_BYTES = 10 * 1024 * 1024;

function cleanMimeType(raw: string, fallback: string): string {
  const base = (raw || "").split(";")[0].trim().toLowerCase();
  return base || fallback;
}

export async function POST(req: NextRequest) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const formData = await req.formData();
    const rawText = formData.get("text");
    const text = typeof rawText === "string" ? rawText.trim() : "";

    const imageEntry = formData.get("image");
    const imageFile =
      imageEntry instanceof File && imageEntry.size > 0 ? imageEntry : null;

    const audioEntry = formData.get("audio");
    const audioFile =
      audioEntry instanceof File && audioEntry.size > 0 ? audioEntry : null;

    if (!text && !imageFile && !audioFile) {
      return NextResponse.json(
        { error: "Kirim teks, foto nota/struk, atau voice note terlebih dahulu." },
        { status: 400 }
      );
    }

    if (
      (imageFile && imageFile.size > MAX_FILE_BYTES) ||
      (audioFile && audioFile.size > MAX_FILE_BYTES)
    ) {
      return NextResponse.json(
        { error: "Ukuran file maksimal 10 MB." },
        { status: 400 }
      );
    }

    let imageBase64: string | undefined;
    let imageMimeType: string | undefined;
    if (imageFile) {
      imageBase64 = Buffer.from(await imageFile.arrayBuffer()).toString("base64");
      imageMimeType = cleanMimeType(imageFile.type, "image/jpeg");
    }

    let audioBase64: string | undefined;
    let audioMimeType: string | undefined;
    if (audioFile) {
      audioBase64 = Buffer.from(await audioFile.arrayBuffer()).toString("base64");
      audioMimeType = cleanMimeType(audioFile.type, "audio/webm");
    }

    const analysis = await analyzeReceiptOrCashflow({
      text: text || undefined,
      imageBase64,
      imageMimeType,
      audioBase64,
      audioMimeType,
    });

    if (!analysis.is_transaction) {
      return NextResponse.json({
        ok: true,
        status: "non_transaction",
        reply:
          analysis.short_note_id ||
          "Kirim foto nota/struk belanja, ketik nominal transaksi, atau rekam voice note untuk dicatat.",
      });
    }

    const ownerKey = session.phoneNumber || session.userId;
    const { business, persisted } = await getOrCreateBusiness(ownerKey);
    const today = getJakartaDateString();

    const tx = await saveTransactionSafe(persisted, {
      business_id: business.id,
      tx_date: today,
      type: analysis.type === "income" ? "income" : "expense",
      source: "owner_receipt",
      category: analysis.category || "Operasional",
      summary: analysis.summary || "Transaksi Usaha",
      amount: Math.max(0, Math.round(Number(analysis.total_amount) || 0)),
      items: Array.isArray(analysis.items) ? analysis.items : [],
      customer_name: null,
      booking_time: null,
      short_note: analysis.short_note_id,
    });

    return NextResponse.json({
      ok: true,
      status: "logged",
      persisted,
      transaction: tx,
      analysis,
    });
  } catch (error) {
    console.error("B2B Receipt API Error:", error);
    return NextResponse.json(
      { error: "Gagal menganalisis nota atau transaksi." },
      { status: 500 }
    );
  }
}

import { GoogleGenAI, Type } from "@google/genai";
import { GeminiCSReply, GeminiReceiptAnalysis } from "@/types/b2b";

const GEMINI_MODEL = process.env.GEMINI_MODEL || "gemini-3.5-flash-lite";

function getGeminiClient() {
  return new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY! });
}

export async function analyzeReceiptOrCashflow(params: {
  text?: string;
  imageBase64?: string;
  imageMimeType?: string;
  audioBase64?: string;
  audioMimeType?: string;
}): Promise<GeminiReceiptAnalysis> {
  const ai = getGeminiClient();

  const inputDesc =
    params.text ||
    (params.audioBase64
      ? "(Rekaman suara / voice note transaksi owner)"
      : "(Foto nota / struk belanja)");

  const prompt = `Kamu adalah asisten keuangan UMKM Indonesia untuk aplikasi Beresin AI.
Tugas: Ekstrak transaksi pemasukan atau pengeluaran dari teks, foto struk/nota, atau voice note owner: "${inputDesc}".

Aturan:
1. Jika input sama sekali bukan transaksi keuangan (misal hanya sapaan "halo" atau "tes"), set is_transaction = false dan isi short_note_id dengan arahan ramah.
2. Tentukan type: "expense" untuk belanja/pembelian/biaya/bayar tagihan, atau "income" untuk penjualan/pemasukan/pembayaran pelanggan. Default ke "expense" jika berupa struk belanja.
3. Tentukan category singkat (contoh: "Bahan Baku", "Operasional", "Gaji", "Listrik & Air", "Marketing", "Penjualan Jasa", "Penjualan Produk").
4. Ekstrak rincian item dan nominal rupiah (integer tanpa titik/koma). Jika nominal ditulis "250rb" atau "250k", konversi menjadi 250000.
5. Tulis short_note_id (1 kalimat singkat, ramah, dan jelas dalam Bahasa Indonesia).`;

  const parts: Array<Record<string, unknown>> = [{ text: prompt }];
  if (params.imageBase64 && params.imageMimeType) {
    parts.push({
      inlineData: { data: params.imageBase64, mimeType: params.imageMimeType },
    });
  }
  if (params.audioBase64 && params.audioMimeType) {
    parts.push({
      inlineData: { data: params.audioBase64, mimeType: params.audioMimeType },
    });
  }

  const response = await ai.models.generateContent({
    model: GEMINI_MODEL,
    contents: [{ role: "user", parts }],
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          is_transaction: { type: Type.BOOLEAN },
          type: { type: Type.STRING },
          category: { type: Type.STRING },
          summary: { type: Type.STRING },
          total_amount: { type: Type.NUMBER },
          items: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                name: { type: Type.STRING },
                qty: { type: Type.STRING },
                price: { type: Type.NUMBER },
              },
              required: ["name", "qty", "price"],
            },
          },
          short_note_id: { type: Type.STRING },
        },
        required: [
          "is_transaction",
          "type",
          "category",
          "summary",
          "total_amount",
          "items",
          "short_note_id",
        ],
      },
    },
  });

  return JSON.parse(response.text || "{}") as GeminiReceiptAnalysis;
}

export async function simulateCustomerServiceReply(params: {
  businessName: string;
  niche: string;
  openHours: string;
  catalogPrompt: string;
  history: Array<{ role: "customer" | "assistant"; text: string }>;
  customerMessage: string;
}): Promise<GeminiCSReply> {
  const ai = getGeminiClient();

  const historyText = params.history
    .slice(-6)
    .map((m) => `${m.role === "customer" ? "Pelanggan" : "CS"}: ${m.text}`)
    .join("\n");

  const prompt = `Kamu adalah Customer Service AI resmi untuk usaha "${params.businessName}" (Bidang: ${params.niche}, Jam Buka: ${params.openHours}).
Katalog & Aturan Usaha:
${params.catalogPrompt}

Riwayat chat sebelumnya:
${historyText || "(Belum ada riwayat)"}

Pesan terbaru dari Pelanggan: "${params.customerMessage}"

Aturan Balasan:
1. Balas dengan ramah, natural, singkat (maksimal 3-4 kalimat), pakai Bahasa Indonesia yang sopan seperti admin toko profesional.
2. Jawab pertanyaan harga/layanan/jadwal sesuai katalog di atas. Jangan mengarang harga di luar katalog.
3. Jika pelanggan sudah sepakat/konfirmasi ingin booking atau memesan layanan/produk tertentu (termasuk jika sudah menyebutkan waktu atau jumlah), set booking_confirmed = true dan isi service_summary, estimated_amount (rupiah integer), customer_name (jika disebut, kalau tidak "Pelanggan Chat"), dan booking_time (jika disebut).
4. Jika pelanggan baru bertanya-tanya, set booking_confirmed = false dan arahkan dengan lembut untuk konfirmasi jadwal/order.`;

  const response = await ai.models.generateContent({
    model: GEMINI_MODEL,
    contents: [{ role: "user", parts: [{ text: prompt }] }],
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          reply_text: { type: Type.STRING },
          booking_confirmed: { type: Type.BOOLEAN },
          customer_name: { type: Type.STRING },
          service_summary: { type: Type.STRING },
          booking_time: { type: Type.STRING },
          estimated_amount: { type: Type.NUMBER },
        },
        required: ["reply_text", "booking_confirmed"],
      },
    },
  });

  return JSON.parse(response.text || "{}") as GeminiCSReply;
}

import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/auth/session";
import { getJakartaDateString } from "@/lib/utils/date";
import { simulateCustomerServiceReply } from "@/lib/ai/b2b";
import { getOrCreateBusiness, saveTransactionSafe } from "@/lib/b2b/store";

export async function POST(req: NextRequest) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json().catch(() => null);
    const customerMessage =
      typeof body?.message === "string" ? body.message.trim() : "";

    if (!customerMessage) {
      return NextResponse.json(
        { error: "Pesan pelanggan tidak boleh kosong." },
        { status: 400 }
      );
    }

    const ownerKey = session.phoneNumber || session.userId;
    const { business, persisted } = await getOrCreateBusiness(ownerKey);

    const businessName =
      typeof body?.businessName === "string" && body.businessName.trim()
        ? body.businessName.trim()
        : business.business_name;
    const niche =
      typeof body?.niche === "string" && body.niche.trim()
        ? body.niche.trim()
        : business.niche;
    const openHours =
      typeof body?.openHours === "string" && body.openHours.trim()
        ? body.openHours.trim()
        : business.open_hours;
    const catalogPrompt =
      typeof body?.catalogPrompt === "string" && body.catalogPrompt.trim()
        ? body.catalogPrompt.trim()
        : business.catalog_prompt;

    const history = Array.isArray(body?.history)
      ? body.history.filter(
          (m: unknown): m is { role: "customer" | "assistant"; text: string } =>
            Boolean(
              m &&
                typeof m === "object" &&
                "role" in m &&
                "text" in m &&
                typeof (m as { text: unknown }).text === "string"
            )
        )
      : [];

    const csReply = await simulateCustomerServiceReply({
      businessName,
      niche,
      openHours,
      catalogPrompt,
      history,
      customerMessage,
    });

    let createdTransaction = null;
    if (csReply.booking_confirmed) {
      const today = getJakartaDateString();
      createdTransaction = await saveTransactionSafe(persisted, {
        business_id: business.id,
        tx_date: today,
        type: "income",
        source: "cs_booking",
        category: "Booking / Order CS",
        summary: csReply.service_summary || "Booking Layanan Pelanggan",
        amount: Math.max(0, Math.round(Number(csReply.estimated_amount) || 0)),
        items: [],
        customer_name: csReply.customer_name || "Pelanggan Chat",
        booking_time: csReply.booking_time || "Terjadwal",
        short_note: `Otomatis dicatat dari chat CS (${niche})`,
      });
    }

    return NextResponse.json({
      ok: true,
      reply: csReply.reply_text,
      bookingConfirmed: csReply.booking_confirmed,
      transaction: createdTransaction,
    });
  } catch (error) {
    console.error("B2B CS Simulate Error:", error);
    return NextResponse.json(
      { error: "Gagal memproses simulasi CS AI." },
      { status: 500 }
    );
  }
}

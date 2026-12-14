import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/auth/session";
import { getSupabaseAdmin } from "@/lib/supabase/admin";
import { getOrCreateBusiness } from "@/lib/b2b/store";

export async function POST(req: NextRequest) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json().catch(() => null);
    const businessName =
      typeof body?.business_name === "string" ? body.business_name.trim() : "";
    const niche = typeof body?.niche === "string" ? body.niche.trim() : "";
    const openHours =
      typeof body?.open_hours === "string" ? body.open_hours.trim() : "";
    const catalogPrompt =
      typeof body?.catalog_prompt === "string"
        ? body.catalog_prompt.trim()
        : "";

    if (!businessName || !catalogPrompt) {
      return NextResponse.json(
        { error: "Nama usaha dan daftar layanan/harga wajib diisi." },
        { status: 400 }
      );
    }

    const ownerKey = session.phoneNumber || session.userId;
    const { business, persisted } = await getOrCreateBusiness(ownerKey);

    if (!persisted) {
      return NextResponse.json({
        ok: true,
        persisted: false,
        business: {
          ...business,
          business_name: businessName,
          niche: niche || business.niche,
          open_hours: openHours || business.open_hours,
          catalog_prompt: catalogPrompt,
        },
      });
    }

    const supabaseAdmin = getSupabaseAdmin();
    const { data: updated, error } = await supabaseAdmin
      .from("businesses")
      .update({
        business_name: businessName,
        niche: niche || business.niche,
        open_hours: openHours || business.open_hours,
        catalog_prompt: catalogPrompt,
        updated_at: new Date().toISOString(),
      })
      .eq("id", business.id)
      .select("*")
      .single();

    if (error || !updated) {
      return NextResponse.json(
        { error: "Gagal menyimpan profil usaha." },
        { status: 500 }
      );
    }

    return NextResponse.json({ ok: true, persisted: true, business: updated });
  } catch (error) {
    console.error("B2B Business Update Error:", error);
    return NextResponse.json(
      { error: "Terjadi kesalahan saat menyimpan profil usaha." },
      { status: 500 }
    );
  }
}

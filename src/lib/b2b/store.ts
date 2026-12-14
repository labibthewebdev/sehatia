import { getSupabaseAdmin } from "@/lib/supabase/admin";
import { BusinessProfile, BusinessTransaction } from "@/types/b2b";

export const DEFAULT_CATALOG_PROMPT = `Layanan & Harga:
1. Facial Detox Glow: Rp185.000 (60 menit)
2. Laser Toning Brightening: Rp350.000 (45 menit)
3. Peeling Acne Care: Rp220.000 (45 menit)
4. Konsultasi Dokter Kulit: Gratis jika ambil treatment (atau Rp75.000)

Info Tambahan:
- Lokasi: Jl. Sudirman No. 45, Jakarta Selatan
- Bisa booking DP Rp50.000 atau bayar di klinik.
- Slot tersedia hari ini jam 14:00, 16:30, dan 19:00 WIB.`;

export function buildDefaultBusiness(ownerKey: string): BusinessProfile {
  return {
    id: `local-${ownerKey}`,
    owner_key: ownerKey,
    business_name: "Klinik Glow Cantika",
    niche: "Klinik Kecantikan",
    catalog_prompt: DEFAULT_CATALOG_PROMPT,
    open_hours: "09:00 - 21:00 WIB",
    plan_tier: "trial",
  };
}

export async function getOrCreateBusiness(
  ownerKey: string
): Promise<{ business: BusinessProfile; persisted: boolean }> {
  try {
    const supabaseAdmin = getSupabaseAdmin();
    const { data: existing, error: selectErr } = await supabaseAdmin
      .from("businesses")
      .select("*")
      .eq("owner_key", ownerKey)
      .maybeSingle();

    if (selectErr) {
      return { business: buildDefaultBusiness(ownerKey), persisted: false };
    }

    if (existing) {
      return { business: existing as BusinessProfile, persisted: true };
    }

    const defaults = buildDefaultBusiness(ownerKey);
    const { data: created, error: insertErr } = await supabaseAdmin
      .from("businesses")
      .insert({
        owner_key: ownerKey,
        business_name: defaults.business_name,
        niche: defaults.niche,
        catalog_prompt: defaults.catalog_prompt,
        open_hours: defaults.open_hours,
        plan_tier: "trial",
      })
      .select("*")
      .single();

    if (insertErr || !created) {
      return { business: defaults, persisted: false };
    }

    return { business: created as BusinessProfile, persisted: true };
  } catch {
    return { business: buildDefaultBusiness(ownerKey), persisted: false };
  }
}

export async function saveTransactionSafe(
  persisted: boolean,
  tx: Omit<BusinessTransaction, "id" | "created_at">
): Promise<BusinessTransaction> {
  const fallback: BusinessTransaction = {
    ...tx,
    id: crypto.randomUUID(),
    created_at: new Date().toISOString(),
  };

  if (!persisted) return fallback;

  try {
    const supabaseAdmin = getSupabaseAdmin();
    const { data, error } = await supabaseAdmin
      .from("transactions")
      .insert(tx)
      .select("*")
      .single();

    if (error || !data) return fallback;
    return data as BusinessTransaction;
  } catch {
    return fallback;
  }
}

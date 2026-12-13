import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/auth/session";
import { getSupabaseAdmin } from "@/lib/supabase/admin";
import { getJakartaDateString } from "@/lib/utils/date";
import { checkUserQuota } from "@/lib/billing/quota";
import { analyzeMealWithGemini } from "@/lib/ai/gemini";
import { FoodLog, UserProfile } from "@/types/sehatia";

const MAX_FILE_BYTES = 10 * 1024 * 1024; // 10 MB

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

    const supabaseAdmin = getSupabaseAdmin();
    const { data: user, error: userError } = await supabaseAdmin
      .from("users")
      .select("*")
      .eq("id", session.userId)
      .single();

    if (userError || !user) {
      return NextResponse.json({ error: "User tidak ditemukan." }, { status: 404 });
    }

    const typedUser = user as UserProfile;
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
        { error: "Kirim teks, foto makanan, atau voice note terlebih dahulu." },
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

    const quota = await checkUserQuota(typedUser, Boolean(imageFile));
    if (!quota.allowed) {
      const message =
        quota.reason === "photo_requires_pro"
          ? "Masa Trial 3 hari telah berakhir. Di mode Free, analisis foto memerlukan Sehatia Pro."
          : `Kuota harian kamu (${quota.usedToday}/${quota.limit}) sudah terpakai hari ini.`;
      return NextResponse.json({ error: message, quota }, { status: 429 });
    }

    const today = getJakartaDateString();
    const { data: todayLogs } = await supabaseAdmin
      .from("food_logs")
      .select("*")
      .eq("user_id", typedUser.id)
      .eq("log_date", today)
      .order("created_at", { ascending: false })
      .limit(1);

    const lastLog = ((todayLogs || [])[0] as FoodLog | undefined) || null;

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

    const analysis = await analyzeMealWithGemini({
      text: text || undefined,
      imageBase64,
      imageMimeType,
      audioBase64,
      audioMimeType,
      lastMealLog: lastLog,
    });

    if (!analysis.is_food_or_drink && !analysis.is_revision_of_last_log) {
      return NextResponse.json({
        ok: true,
        status: "non_food",
        reply:
          analysis.short_feedback_id ||
          "Ceritakan makananmu, kirim foto, atau rekam voice note untuk mulai mencatat ya.",
      });
    }

    if (analysis.is_revision_of_last_log && lastLog) {
      const { data: updated, error: updateError } = await supabaseAdmin
        .from("food_logs")
        .update({
          meal_summary: analysis.meal_summary,
          items: analysis.items,
          total_calories: Math.round(analysis.totals.calories),
          total_protein_g: analysis.totals.protein_g,
          total_carbs_g: analysis.totals.carbs_g,
          total_fat_g: analysis.totals.fat_g,
          total_sugar_g: analysis.totals.sugar_g,
          ai_confidence: analysis.ai_confidence,
          short_feedback: analysis.short_feedback_id,
          updated_at: new Date().toISOString(),
        })
        .eq("id", lastLog.id)
        .select("*")
        .single();

      if (updateError || !updated) {
        return NextResponse.json(
          { error: "Gagal memperbarui catatan makanan." },
          { status: 500 }
        );
      }

      return NextResponse.json({
        ok: true,
        status: "revised",
        log: updated as FoodLog,
        analysis,
      });
    }

    const rawInputText =
      text ||
      (audioFile && imageFile
        ? "[Foto + Voice Note]"
        : audioFile
        ? "[Voice Note]"
        : "[Foto Makanan]");

    const { data: inserted, error: insertError } = await supabaseAdmin
      .from("food_logs")
      .insert({
        user_id: typedUser.id,
        log_date: today,
        meal_type: ["breakfast", "lunch", "dinner", "snack"].includes(
          analysis.meal_type
        )
          ? analysis.meal_type
          : "snack",
        raw_input_text: rawInputText,
        image_url: null,
        meal_summary: analysis.meal_summary,
        items: analysis.items,
        total_calories: Math.round(analysis.totals.calories),
        total_protein_g: analysis.totals.protein_g,
        total_carbs_g: analysis.totals.carbs_g,
        total_fat_g: analysis.totals.fat_g,
        total_sugar_g: analysis.totals.sugar_g,
        ai_confidence: analysis.ai_confidence,
        short_feedback: analysis.short_feedback_id,
      })
      .select("*")
      .single();

    if (insertError || !inserted) {
      return NextResponse.json(
        { error: "Gagal menyimpan catatan makanan." },
        { status: 500 }
      );
    }

    return NextResponse.json({
      ok: true,
      status: "logged",
      log: inserted as FoodLog,
      analysis,
    });
  } catch (error) {
    console.error("Analyze Meal API Error:", error);
    return NextResponse.json(
      { error: "Terjadi kesalahan saat menganalisis makanan." },
      { status: 500 }
    );
  }
}

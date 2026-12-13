import { NextRequest, NextResponse } from "next/server";
import { createTelegramLoginToken } from "@/lib/auth/session";
import { getSupabaseAdmin } from "@/lib/supabase/admin";
import { getJakartaDateString } from "@/lib/utils/date";
import { calculateDailyTargets } from "@/lib/utils/nutrition";
import { checkUserQuota } from "@/lib/billing/quota";
import {
  analyzeMealWithGemini,
  parseOnboardingReply,
} from "@/lib/ai/gemini";
import {
  downloadTelegramFileAsBase64,
  escapeHtml,
  sendTelegramChatAction,
  sendTelegramMessage,
} from "@/lib/telegram/bot";
import { FoodLog, UserProfile } from "@/types/sehatia";

interface TelegramPhotoSize {
  file_id: string;
  file_size?: number;
}

interface TelegramMessage {
  message_id: number;
  chat: {
    id: number;
    type: string;
  };
  from?: {
    id: number;
    first_name?: string;
    username?: string;
  };
  text?: string;
  caption?: string;
  photo?: TelegramPhotoSize[];
  voice?: {
    file_id: string;
    mime_type?: string;
  };
  audio?: {
    file_id: string;
    mime_type?: string;
  };
}

export async function GET() {
  return NextResponse.json({
    ok: true,
    service: "Sehatia Telegram Webhook",
    hasTelegramToken: Boolean(process.env.TELEGRAM_BOT_TOKEN),
    hasGeminiKey: Boolean(process.env.GEMINI_API_KEY),
    hasSupabaseUrl: Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL),
    hasSupabaseServiceKey: Boolean(process.env.SUPABASE_SERVICE_ROLE_KEY),
  });
}

export async function POST(req: NextRequest) {
  try {
    const update = await req.json().catch(() => null);
    const msg = update?.message as TelegramMessage | undefined;

    if (!msg || !msg.chat?.id || msg.chat.type !== "private") {
      return NextResponse.json({ ok: true, ignored: true });
    }

    const chatId = msg.chat.id;
    const userKey = `tg:${chatId}`;
    const messageText = (msg.text || msg.caption || "").trim();
    const photoList = msg.photo || [];
    const largestPhoto =
      photoList.length > 0 ? photoList[photoList.length - 1] : null;
    const voiceOrAudio = msg.voice || msg.audio || null;

    if (!messageText && !largestPhoto && !voiceOrAudio) {
      return NextResponse.json({ ok: true, ignored: "unsupported_media" });
    }

    const supabaseAdmin = getSupabaseAdmin();
    const appUrl =
      process.env.NEXT_PUBLIC_APP_URL || "https://sehatia-blush.vercel.app";
    const adminWa =
      process.env.NEXT_PUBLIC_ADMIN_WA_NUMBER ||
      process.env.NEXT_PUBLIC_WA_BOT_NUMBER ||
      "6285720276493";

    await sendTelegramChatAction(chatId, "typing");

    // 1. Cek atau buat user baru
    const { data: existingUser, error: selectError } = await supabaseAdmin
      .from("users")
      .select("*")
      .eq("phone_number", userKey)
      .maybeSingle();

    if (selectError) {
      console.error("Telegram DB select error:", selectError);
      return NextResponse.json({ ok: true, error: "db_select" });
    }

    if (!existingUser) {
      const firstName = msg.from?.first_name || null;
      const { error: insertError } = await supabaseAdmin.from("users").insert({
        phone_number: userKey,
        name: firstName,
        onboarding_step: "ask_profile",
        plan_tier: "trial",
      });

      if (insertError) {
        console.error("Telegram DB insert error:", insertError);
        return NextResponse.json({ ok: true, error: "db_insert" });
      }

      await sendTelegramMessage(
        chatId,
        `Halo${firstName ? ` <b>${escapeHtml(firstName)}</b>` : ""}! Selamat datang di <b>Sehatia</b> 🥗\n\nSaya asisten gizi AI pribadimu di Telegram. Sebelum mulai mencatat makanan, beri tahu data singkatmu dulu ya agar target kalorimu akurat:\n\n<b>Jenis kelamin, Usia, Tinggi (cm), Berat (kg), dan Target</b>\nContoh: <i>Pria, 27 thn, 172 cm, 75 kg, mau turun ke 68 kg</i>`
      );

      return NextResponse.json({ ok: true, status: "onboarding_started" });
    }

    const typedUser = existingUser as UserProfile;
    const lowerText = messageText.toLowerCase();

    // 2. Perintah khusus (/start, /dashboard, /login, /upgrade)
    if (lowerText === "/start") {
      if (typedUser.onboarding_step !== "completed") {
        await sendTelegramMessage(
          chatId,
          `Halo! Lengkapi dulu profil singkatmu dalam satu pesan ya:\n\n<b>Jenis kelamin, Usia, Tinggi (cm), Berat (kg), dan Target</b>\nContoh: <i>Wanita, 25 thn, 160 cm, 62 kg, mau turun ke 55 kg</i>`
        );
      } else {
        await sendTelegramMessage(
          chatId,
          `🥗 <b>Sehatia siap mencatat!</b>\n\nKirimkan:\n• <b>Teks</b> nama makanan\n• <b>Foto</b> makanan\n• <b>Voice Note</b> cerita makanmu\n\nKetik /dashboard untuk membuka Web Dashboard kamu.`
        );
      }
      return NextResponse.json({ ok: true, status: "start_handled" });
    }

    if (
      lowerText === "/dashboard" ||
      lowerText === "dashboard" ||
      lowerText === "/login" ||
      lowerText === "login"
    ) {
      const loginToken = await createTelegramLoginToken({
        userId: typedUser.id,
        phoneNumber: typedUser.phone_number,
      });
      const magicUrl = `${appUrl}/api/auth/telegram-login?token=${encodeURIComponent(
        loginToken
      )}`;

      await sendTelegramMessage(
        chatId,
        `📊 <b>Web Dashboard Sehatia</b>\nKlik tautan di bawah untuk langsung masuk ke dashboard (berlaku 15 menit):\n\n${magicUrl}`
      );
      return NextResponse.json({ ok: true, status: "dashboard_sent" });
    }

    if (lowerText === "/upgrade" || lowerText === "upgrade" || lowerText === "/pro") {
      const waUpgradeLink = `https://wa.me/${adminWa}?text=${encodeURIComponent(
        `Halo Admin Sehatia, saya mau aktivasi Sehatia Pro untuk akun ${userKey}`
      )}`;
      await sendTelegramMessage(
        chatId,
        `✨ <b>Upgrade ke Sehatia Pro</b>\n\n• Hingga 15x analisis foto, voice note & teks/hari\n• Koreksi porsi otomatis lewat chat\n• Grafik & riwayat nutrisi lengkap\n\nPaket mulai <b>Rp39.000/bulan</b>. Hubungi admin untuk aktivasi:\n${waUpgradeLink}`
      );
      return NextResponse.json({ ok: true, status: "upgrade_sent" });
    }

    // 3. Proses Onboarding jika belum lengkap
    if (typedUser.onboarding_step !== "completed") {
      if (!messageText) {
        await sendTelegramMessage(
          chatId,
          `Kirim data profilmu lewat teks dulu ya:\n<b>Jenis kelamin, Usia, Tinggi (cm), dan Berat (kg)</b>\nContoh: <i>Pria, 27 thn, 172 cm, 75 kg, mau turun ke 68 kg</i>`
        );
        return NextResponse.json({ ok: true, status: "onboarding_need_text" });
      }

      const parsed = await parseOnboardingReply(messageText);
      if (!parsed.is_complete) {
        await sendTelegramMessage(
          chatId,
          escapeHtml(
            parsed.missing_fields_prompt ||
              "Mohon lengkapi data: Jenis kelamin, Usia, Tinggi (cm), dan Berat (kg)."
          )
        );
        return NextResponse.json({ ok: true, status: "onboarding_incomplete" });
      }

      const targets = calculateDailyTargets({
        gender: parsed.gender!,
        age: parsed.age!,
        height_cm: parsed.height_cm!,
        current_weight_kg: parsed.current_weight_kg!,
        goal: parsed.goal,
      });

      await supabaseAdmin
        .from("users")
        .update({
          name: parsed.name || typedUser.name,
          gender: parsed.gender,
          age: parsed.age,
          height_cm: parsed.height_cm,
          current_weight_kg: parsed.current_weight_kg,
          target_weight_kg: parsed.target_weight_kg || null,
          goal: parsed.goal,
          onboarding_step: "completed",
          ...targets,
          updated_at: new Date().toISOString(),
        })
        .eq("id", typedUser.id);

      await sendTelegramMessage(
        chatId,
        `✅ <b>Profil & Target Harian Siap!</b>\n\n🎯 <b>Target Kalori:</b> ${targets.daily_calorie_target.toLocaleString(
          "id-ID"
        )} kkal/hari\n🥩 <b>Protein:</b> ${targets.daily_protein_target_g}g | 🍚 <b>Karbo:</b> ${targets.daily_carbs_target_g}g | 🥑 <b>Lemak:</b> ${targets.daily_fat_target_g}g\n\nKamu mendapat <b>Trial Gratis 3 Hari</b> (3x analisis/hari).\nSekarang silakan kirim <b>foto makanan</b>, <b>voice note</b>, atau ketik menu yang baru kamu makan!\n\nKetik /dashboard kapan saja untuk lihat grafik.`
      );

      return NextResponse.json({ ok: true, status: "onboarding_completed" });
    }

    // 4. Cek kuota harian
    const quota = await checkUserQuota(typedUser, Boolean(largestPhoto));
    if (!quota.allowed) {
      const waUpgradeLink = `https://wa.me/${adminWa}?text=${encodeURIComponent(
        `Halo Admin Sehatia, saya mau upgrade ke Sehatia Pro untuk akun ${userKey}`
      )}`;
      const reasonMsg =
        quota.reason === "photo_requires_pro"
          ? "Masa Trial 3 hari kamu telah berakhir. Di mode Free, analisis foto memerlukan <b>Sehatia Pro</b>."
          : `Kuota harian kamu (${quota.usedToday}/${quota.limit}) sudah terpakai hari ini.`;

      await sendTelegramMessage(
        chatId,
        `⚠️ ${reasonMsg}\n\nAktifkan <b>Sehatia Pro</b> (Rp39.000/bln) untuk hingga 15x analisis setiap hari:\n${waUpgradeLink}`
      );
      return NextResponse.json({ ok: true, status: "quota_exceeded" });
    }

    // 5. Ambil log terakhir hari ini untuk mendukung revisi
    const today = getJakartaDateString();
    const { data: todayLogs } = await supabaseAdmin
      .from("food_logs")
      .select("*")
      .eq("user_id", typedUser.id)
      .eq("log_date", today)
      .order("created_at", { ascending: false });

    const logsList = (todayLogs || []) as FoodLog[];
    const lastLog = logsList[0] || null;

    // 6. Unduh foto / voice note jika ada
    const imageMedia = largestPhoto
      ? await downloadTelegramFileAsBase64(largestPhoto.file_id, "image/jpeg")
      : null;

    const audioMedia = voiceOrAudio
      ? await downloadTelegramFileAsBase64(
          voiceOrAudio.file_id,
          voiceOrAudio.mime_type || "audio/ogg"
        )
      : null;

    // 7. Analisis lewat Gemini
    const analysis = await analyzeMealWithGemini({
      text: messageText || undefined,
      imageBase64: imageMedia?.base64,
      imageMimeType: imageMedia?.mimeType,
      audioBase64: audioMedia?.base64,
      audioMimeType: audioMedia?.mimeType,
      lastMealLog: lastLog,
    });

    if (!analysis.is_food_or_drink && !analysis.is_revision_of_last_log) {
      await sendTelegramMessage(
        chatId,
        escapeHtml(
          analysis.short_feedback_id ||
            "Kirimkan foto makanan, voice note, atau ketik nama makanan yang baru kamu konsumsi ya."
        )
      );
      return NextResponse.json({ ok: true, status: "non_food_ignored" });
    }

    // 8. Simpan atau perbarui log makanan
    if (analysis.is_revision_of_last_log && lastLog) {
      await supabaseAdmin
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
        .eq("id", lastLog.id);

      logsList[0] = {
        ...lastLog,
        meal_summary: analysis.meal_summary,
        total_calories: Math.round(analysis.totals.calories),
        total_protein_g: analysis.totals.protein_g,
        total_carbs_g: analysis.totals.carbs_g,
        total_fat_g: analysis.totals.fat_g,
      };
    } else {
      const rawInputText =
        messageText ||
        (audioMedia ? "[Telegram Voice Note]" : "[Telegram Foto]");

      const { data: inserted } = await supabaseAdmin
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

      if (inserted) {
        logsList.unshift(inserted as FoodLog);
      }
    }

    // 9. Hitung akumulasi hari ini & kirim balasan
    const totalCalToday = logsList.reduce(
      (sum, item) => sum + Number(item.total_calories || 0),
      0
    );
    const remainingCal = typedUser.daily_calorie_target - totalCalToday;

    const itemLines = analysis.items
      .map(
        (it) =>
          `• ${escapeHtml(it.name)} (${escapeHtml(
            it.estimated_portion
          )}): <b>${Math.round(it.calories)} kkal</b>`
      )
      .join("\n");

    const statusLine =
      remainingCal >= 0
        ? `Sisa kuota hari ini: <b>${remainingCal.toLocaleString("id-ID")} kkal</b>`
        : `Melebihi target harian: <b>+${Math.abs(remainingCal).toLocaleString(
            "id-ID"
          )} kkal</b>`;

    const headerTitle = analysis.is_revision_of_last_log
      ? "✏️ <b>Catatan Diperbarui</b>"
      : "🍽️ <b>Tercatat di Sehatia</b>";

    const replyMessage = `${headerTitle}\n<b>${escapeHtml(
      analysis.meal_summary
    )}</b>\n\n${itemLines}\n\n🔥 <b>Total:</b> ${Math.round(
      analysis.totals.calories
    )} kkal | 🥩 Protein: ${Math.round(
      analysis.totals.protein_g
    )}g | 🍚 Karbo: ${Math.round(
      analysis.totals.carbs_g
    )}g | 🥑 Lemak: ${Math.round(
      analysis.totals.fat_g
    )}g\n\n💡 <i>${escapeHtml(
      analysis.short_feedback_id
    )}</i>\n\n📊 Hari ini: <b>${totalCalToday.toLocaleString(
      "id-ID"
    )} / ${typedUser.daily_calorie_target.toLocaleString(
      "id-ID"
    )} kkal</b> (${statusLine})\n<i>(Balas jika ingin koreksi porsi, misal: "nasinya setengah")</i>`;

    await sendTelegramMessage(chatId, replyMessage);

    return NextResponse.json({ ok: true, status: "logged" });
  } catch (error) {
    console.error("Webhook Telegram Error:", error);
    return NextResponse.json({ ok: true, error: "internal_error" });
  }
}

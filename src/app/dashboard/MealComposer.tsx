"use client";

import { useEffect, useRef, useState } from "react";
import {
  ArrowUp,
  Camera,
  Loader2,
  Mic,
  Sparkles,
  Square,
  X,
} from "lucide-react";
import { FoodLog, GeminiMealAnalysis } from "@/types/sehatia";

interface ChatEntry {
  id: string;
  userText?: string;
  userHasImage?: boolean;
  userHasAudio?: boolean;
  status: "logged" | "revised" | "non_food";
  reply?: string;
  log?: FoodLog;
  analysis?: GeminiMealAnalysis;
}

interface Props {
  onMealLogged: (log: FoodLog, isRevision: boolean) => void;
}

function formatDuration(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${m}:${s.toString().padStart(2, "0")}`;
}

export default function MealComposer({ onMealLogged }: Props) {
  const [text, setText] = useState("");
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);

  const [audioFile, setAudioFile] = useState<File | null>(null);
  const [audioPreview, setAudioPreview] = useState<string | null>(null);
  const [audioDuration, setAudioDuration] = useState(0);

  const [isRecording, setIsRecording] = useState(false);
  const [recordingSeconds, setRecordingSeconds] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [entries, setEntries] = useState<ChatEntry[]>([]);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const recordStartRef = useRef<number>(0);

  useEffect(() => {
    return () => {
      if (imagePreview) URL.revokeObjectURL(imagePreview);
      if (audioPreview) URL.revokeObjectURL(audioPreview);
      if (timerRef.current) clearInterval(timerRef.current);
      streamRef.current?.getTracks().forEach((t) => t.stop());
    };
  }, [imagePreview, audioPreview]);

  function clearImage() {
    if (imagePreview) URL.revokeObjectURL(imagePreview);
    setImageFile(null);
    setImagePreview(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
  }

  function clearAudio() {
    if (audioPreview) URL.revokeObjectURL(audioPreview);
    setAudioFile(null);
    setAudioPreview(null);
    setAudioDuration(0);
  }

  function handleImageSelect(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 10 * 1024 * 1024) {
      setError("Ukuran foto maksimal 10 MB.");
      return;
    }
    setError("");
    if (imagePreview) URL.revokeObjectURL(imagePreview);
    setImageFile(file);
    setImagePreview(URL.createObjectURL(file));
  }

  async function toggleRecording() {
    if (isRecording) {
      mediaRecorderRef.current?.stop();
      setIsRecording(false);
      if (timerRef.current) {
        clearInterval(timerRef.current);
        timerRef.current = null;
      }
      return;
    }

    setError("");
    if (!navigator.mediaDevices?.getUserMedia) {
      setError("Browser ini tidak mendukung perekaman suara.");
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;

      const preferredTypes = [
        "audio/webm;codecs=opus",
        "audio/webm",
        "audio/mp4",
        "audio/ogg",
      ];
      const mimeType =
        preferredTypes.find((t) => MediaRecorder.isTypeSupported(t)) || "";

      const recorder = mimeType
        ? new MediaRecorder(stream, { mimeType })
        : new MediaRecorder(stream);

      chunksRef.current = [];
      recordStartRef.current = Date.now();
      setRecordingSeconds(0);

      recorder.ondataavailable = (ev) => {
        if (ev.data.size > 0) chunksRef.current.push(ev.data);
      };

      recorder.onstop = () => {
        const finalType = recorder.mimeType || "audio/webm";
        const ext = finalType.includes("mp4")
          ? "m4a"
          : finalType.includes("ogg")
          ? "ogg"
          : "webm";
        const blob = new Blob(chunksRef.current, { type: finalType });
        const file = new File([blob], `voice-note.${ext}`, { type: finalType });
        const elapsed = Math.max(
          1,
          Math.round((Date.now() - recordStartRef.current) / 1000)
        );

        clearAudio();
        setAudioFile(file);
        setAudioPreview(URL.createObjectURL(blob));
        setAudioDuration(elapsed);

        stream.getTracks().forEach((t) => t.stop());
        streamRef.current = null;
      };

      mediaRecorderRef.current = recorder;
      recorder.start();
      setIsRecording(true);

      timerRef.current = setInterval(() => {
        setRecordingSeconds((s) => s + 1);
      }, 1000);
    } catch {
      setError("Izin mikrofon ditolak atau tidak tersedia.");
    }
  }

  async function handleSubmit(e?: React.FormEvent) {
    e?.preventDefault();
    if (loading || isRecording) return;

    const trimmed = text.trim();
    if (!trimmed && !imageFile && !audioFile) return;

    setLoading(true);
    setError("");

    const snapshotText = trimmed;
    const hasImage = Boolean(imageFile);
    const hasAudio = Boolean(audioFile);

    const formData = new FormData();
    if (trimmed) formData.append("text", trimmed);
    if (imageFile) formData.append("image", imageFile);
    if (audioFile) formData.append("audio", audioFile);

    try {
      const res = await fetch("/api/meals/analyze", {
        method: "POST",
        body: formData,
      });
      const data = await res.json();

      if (!res.ok) {
        setError(data.error || "Gagal menganalisis makanan.");
        return;
      }

      setText("");
      clearImage();
      clearAudio();

      if (data.status === "non_food") {
        setEntries((prev) => [
          ...prev.slice(-3),
          {
            id: crypto.randomUUID(),
            userText: snapshotText || undefined,
            userHasImage: hasImage,
            userHasAudio: hasAudio,
            status: "non_food",
            reply: data.reply,
          },
        ]);
        return;
      }

      const savedLog = data.log as FoodLog;
      const isRevision = data.status === "revised";
      onMealLogged(savedLog, isRevision);

      setEntries((prev) => [
        ...prev.slice(-3),
        {
          id: crypto.randomUUID(),
          userText: snapshotText || undefined,
          userHasImage: hasImage,
          userHasAudio: hasAudio,
          status: isRevision ? "revised" : "logged",
          log: savedLog,
          analysis: data.analysis as GeminiMealAnalysis,
        },
      ]);
    } catch {
      setError("Gagal terhubung ke server. Coba lagi.");
    } finally {
      setLoading(false);
    }
  }

  const canSend =
    !loading &&
    !isRecording &&
    (text.trim().length > 0 || Boolean(imageFile) || Boolean(audioFile));

  return (
    <section className="rounded-[28px] border border-black/[0.06] bg-white p-6 shadow-[0_4px_20px_rgba(0,0,0,0.03)]">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold tracking-tight">
            Catat Makanan
          </h2>
          <p className="mt-0.5 text-xs text-[#6E6E73]">
            Kirim teks, foto makanan, atau voice note — AI langsung menghitung
            kalorinya.
          </p>
        </div>
        <span className="hidden items-center gap-1 rounded-full bg-emerald-50 px-3 py-1 text-[11px] font-medium text-emerald-700 sm:inline-flex">
          <Sparkles className="h-3 w-3" />
          AI Nutritionist
        </span>
      </div>

      {/* Riwayat singkat chat sesi ini */}
      {entries.length > 0 && (
        <div className="mt-5 space-y-3 border-t border-black/[0.05] pt-4">
          {entries.map((entry) => (
            <div key={entry.id} className="space-y-2">
              <div className="ml-auto w-fit max-w-[85%] rounded-2xl rounded-tr-sm bg-[#1D1D1F] px-3.5 py-2 text-xs text-white">
                <div className="flex flex-wrap items-center gap-1.5">
                  {entry.userHasImage && (
                    <span className="rounded-full bg-white/15 px-2 py-0.5 text-[10px]">
                      📷 Foto
                    </span>
                  )}
                  {entry.userHasAudio && (
                    <span className="rounded-full bg-white/15 px-2 py-0.5 text-[10px]">
                      🎙️ Voice Note
                    </span>
                  )}
                  {entry.userText && <span>{entry.userText}</span>}
                </div>
              </div>

              {entry.status === "non_food" ? (
                <div className="max-w-[90%] rounded-2xl rounded-tl-sm bg-[#F5F5F7] px-4 py-3 text-xs leading-relaxed text-[#1D1D1F]">
                  {entry.reply}
                </div>
              ) : (
                entry.log && (
                  <div className="max-w-[92%] rounded-2xl rounded-tl-sm border border-black/[0.05] bg-[#F5F5F7] p-4 text-xs">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-emerald-700">
                        {entry.status === "revised"
                          ? "✏️ Catatan Diperbarui"
                          : "🍽️ Tercatat di Sehatia"}
                      </span>
                      <span className="rounded-full bg-white px-2.5 py-0.5 font-semibold text-[#1D1D1F]">
                        {entry.log.total_calories} kkal
                      </span>
                    </div>

                    <p className="mt-1 font-semibold text-[#1D1D1F]">
                      {entry.log.meal_summary}
                    </p>

                    {entry.log.items?.length > 0 && (
                      <ul className="mt-2 space-y-1 text-[#6E6E73]">
                        {entry.log.items.map((it, idx) => (
                          <li
                            key={idx}
                            className="flex items-center justify-between gap-2"
                          >
                            <span>
                              • {it.name} ({it.estimated_portion})
                            </span>
                            <span className="font-medium text-[#1D1D1F]">
                              {Math.round(it.calories)} kkal
                            </span>
                          </li>
                        ))}
                      </ul>
                    )}

                    <div className="mt-2.5 flex flex-wrap gap-1.5 text-[11px] text-[#6E6E73]">
                      <span className="rounded-full bg-white px-2.5 py-0.5">
                        Protein {Math.round(Number(entry.log.total_protein_g))}g
                      </span>
                      <span className="rounded-full bg-white px-2.5 py-0.5">
                        Karbo {Math.round(Number(entry.log.total_carbs_g))}g
                      </span>
                      <span className="rounded-full bg-white px-2.5 py-0.5">
                        Lemak {Math.round(Number(entry.log.total_fat_g))}g
                      </span>
                    </div>

                    {entry.log.short_feedback && (
                      <p className="mt-2.5 italic text-[#6E6E73]">
                        💡 {entry.log.short_feedback}
                      </p>
                    )}
                  </div>
                )
              )}
            </div>
          ))}
        </div>
      )}

      {error && (
        <div className="mt-4 rounded-2xl border border-red-200 bg-red-50 px-4 py-2.5 text-xs text-red-700">
          {error}
        </div>
      )}

      {/* Composer */}
      <form
        onSubmit={handleSubmit}
        className="mt-4 rounded-3xl border border-black/[0.07] bg-[#F5F5F7] p-2.5 transition focus-within:border-emerald-600/40 focus-within:bg-white"
      >
        {/* Preview Lampiran Foto & VN */}
        {(imagePreview || audioPreview) && (
          <div className="mb-2.5 flex flex-wrap items-center gap-2 px-1.5 pt-1">
            {imagePreview && (
              <div className="relative h-14 w-14 overflow-hidden rounded-2xl border border-black/10 bg-white">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={imagePreview}
                  alt="Preview makanan"
                  className="h-full w-full object-cover"
                />
                <button
                  type="button"
                  onClick={clearImage}
                  aria-label="Hapus foto"
                  className="absolute right-1 top-1 flex h-5 w-5 items-center justify-center rounded-full bg-black/70 text-white transition hover:bg-black"
                >
                  <X className="h-3 w-3" />
                </button>
              </div>
            )}

            {audioPreview && (
              <div className="flex items-center gap-2 rounded-2xl border border-black/10 bg-white px-3 py-1.5 text-xs">
                <audio src={audioPreview} controls className="h-7 w-44 sm:w-56" />
                <span className="text-[11px] text-[#6E6E73]">
                  {formatDuration(audioDuration)}
                </span>
                <button
                  type="button"
                  onClick={clearAudio}
                  aria-label="Hapus voice note"
                  className="rounded-full p-1 text-[#6E6E73] transition hover:bg-black/5 hover:text-[#1D1D1F]"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            )}
          </div>
        )}

        <div className="flex items-center gap-2">
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            onChange={handleImageSelect}
            className="hidden"
          />

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            disabled={loading || isRecording}
            title="Unggah atau ambil foto makanan"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-[#6E6E73] transition hover:bg-black/[0.06] hover:text-[#1D1D1F] disabled:opacity-40"
          >
            <Camera className="h-4 w-4" />
          </button>

          <button
            type="button"
            onClick={toggleRecording}
            disabled={loading}
            title={isRecording ? "Hentikan rekaman" : "Rekam voice note"}
            className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full transition disabled:opacity-40 ${
              isRecording
                ? "bg-red-500 text-white hover:bg-red-600"
                : "text-[#6E6E73] hover:bg-black/[0.06] hover:text-[#1D1D1F]"
            }`}
          >
            {isRecording ? (
              <Square className="h-3.5 w-3.5 fill-current" />
            ) : (
              <Mic className="h-4 w-4" />
            )}
          </button>

          {isRecording ? (
            <div className="flex flex-1 items-center gap-2 px-2 text-xs font-medium text-red-600">
              <span className="h-2 w-2 animate-pulse rounded-full bg-red-500" />
              <span>Merekam voice note… {formatDuration(recordingSeconds)}</span>
            </div>
          ) : (
            <input
              type="text"
              value={text}
              onChange={(e) => setText(e.target.value)}
              disabled={loading}
              placeholder="Contoh: Nasi goreng telur 2 + es teh tawar..."
              className="w-full bg-transparent px-1 py-2 text-sm text-[#1D1D1F] placeholder:text-[#6E6E73]/75 focus:outline-none"
            />
          )}

          <button
            type="submit"
            disabled={!canSend}
            aria-label="Kirim"
            className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full transition ${
              canSend
                ? "bg-emerald-600 text-white hover:bg-emerald-700"
                : "bg-black/10 text-[#6E6E73] opacity-60"
            }`}
          >
            {loading ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <ArrowUp className="h-4 w-4" />
            )}
          </button>
        </div>
      </form>
    </section>
  );
}

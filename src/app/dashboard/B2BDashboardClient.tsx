"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowDownRight,
  ArrowUp,
  ArrowUpRight,
  Bot,
  Camera,
  Check,
  Loader2,
  LogOut,
  Mic,
  Moon,
  Receipt,
  Save,
  Sparkles,
  Square,
  Trash2,
  TrendingUp,
  X,
} from "lucide-react";
import { BusinessProfile, BusinessTransaction } from "@/types/b2b";

interface Props {
  initialBusiness: BusinessProfile;
  initialTransactions: BusinessTransaction[];
  last7Dates: string[];
  todayDate: string;
  persisted: boolean;
}

const NICHE_PRESETS = [
  {
    label: "Klinik Kecantikan",
    business_name: "Klinik Glow Cantika",
    niche: "Klinik Kecantikan",
    open_hours: "09:00 - 21:00 WIB",
    catalog_prompt: `Layanan & Harga:
1. Facial Detox Glow: Rp185.000 (60 menit)
2. Laser Toning Brightening: Rp350.000 (45 menit)
3. Peeling Acne Care: Rp220.000 (45 menit)
4. Konsultasi Dokter Kulit: Gratis jika ambil treatment (atau Rp75.000)

Info Tambahan:
- Lokasi: Jl. Sudirman No. 45, Jakarta Selatan
- Slot tersedia hari ini jam 14:00, 16:30, dan 19:00 WIB.`,
  },
  {
    label: "Barbershop",
    business_name: "Gentleman Cut Barbershop",
    niche: "Barbershop & Grooming",
    open_hours: "10:00 - 22:00 WIB",
    catalog_prompt: `Layanan & Harga:
1. Haircut + Wash + Styling: Rp65.000
2. Haircut + Beard Trim: Rp85.000
3. Creambath Cooling Mint: Rp55.000
4. Hair Coloring / Perm: Mulai Rp200.000

Info Tambahan:
- Lokasi: Ruko Melati No. 12
- Bisa booking jam 15:00, 17:00, 19:30, dan 20:30 WIB.`,
  },
  {
    label: "Toko Kue & Katering",
    business_name: "Dapur Manis Nusantara",
    niche: "Kuliner & Katering",
    open_hours: "07:00 - 20:00 WIB",
    catalog_prompt: `Menu & Harga:
1. Snack Box Premium (3 kue + air): Rp22.000/box (min. 10 box)
2. Nasi Kotak Ayam Bakar Madu: Rp35.000/box
3. Brownies Fudgy Panggang (20x10cm): Rp75.000
4. Kue Tart Custom 18cm: Mulai Rp250.000

Info Tambahan:
- Pengiriman area kota ongkir flat Rp15.000
- Pemesanan H-1 sebelum jam 18:00 WIB.`,
  },
];

function formatRupiah(amount: number): string {
  return `Rp${Math.round(amount).toLocaleString("id-ID")}`;
}

function formatDuration(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${m}:${s.toString().padStart(2, "0")}`;
}

export default function B2BDashboardClient({
  initialBusiness,
  initialTransactions,
  last7Dates,
  todayDate,
  persisted,
}: Props) {
  const router = useRouter();
  const [business, setBusiness] = useState<BusinessProfile>(initialBusiness);
  const [transactions, setTransactions] =
    useState<BusinessTransaction[]>(initialTransactions);
  const [activeDoor, setActiveDoor] = useState<"owner" | "customer">("owner");
  const [deletingId, setDeletingId] = useState<string | null>(null);

  // State Pintu Owner (#1 Nota / Kas / VN)
  const [ownerText, setOwnerText] = useState("");
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [audioFile, setAudioFile] = useState<File | null>(null);
  const [audioPreview, setAudioPreview] = useState<string | null>(null);
  const [audioDuration, setAudioDuration] = useState(0);
  const [isRecording, setIsRecording] = useState(false);
  const [recordingSeconds, setRecordingSeconds] = useState(0);
  const [ownerLoading, setOwnerLoading] = useState(false);
  const [ownerError, setOwnerError] = useState("");
  const [ownerFeedback, setOwnerFeedback] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const recordStartRef = useRef<number>(0);

  // State Pintu Pelanggan (#2 Simulasi CS & Katalog)
  const [csMessages, setCsMessages] = useState<
    Array<{
      id: string;
      role: "customer" | "assistant";
      text: string;
      bookingConfirmed?: boolean;
    }>
  >([
    {
      id: "welcome-cs",
      role: "assistant",
      text: `Halo! Selamat datang di ${initialBusiness.business_name}. Ada layanan atau jadwal yang ingin Kakak tanyakan?`,
    },
  ]);
  const [csInput, setCsInput] = useState("");
  const [csLoading, setCsLoading] = useState(false);
  const [csError, setCsError] = useState("");
  const [savingBiz, setSavingBiz] = useState(false);
  const [savedBizBadge, setSavedBizBadge] = useState(false);

  useEffect(() => {
    return () => {
      if (imagePreview) URL.revokeObjectURL(imagePreview);
      if (audioPreview) URL.revokeObjectURL(audioPreview);
      if (timerRef.current) clearInterval(timerRef.current);
      streamRef.current?.getTracks().forEach((t) => t.stop());
    };
  }, [imagePreview, audioPreview]);

  const todayTx = transactions.filter((t) => t.tx_date === todayDate);
  const totalIncome = todayTx
    .filter((t) => t.type === "income")
    .reduce((s, t) => s + Number(t.amount || 0), 0);
  const totalExpense = todayTx
    .filter((t) => t.type === "expense")
    .reduce((s, t) => s + Number(t.amount || 0), 0);
  const netProfit = totalIncome - totalExpense;
  const bookingCount = todayTx.filter((t) => t.source === "cs_booking").length;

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
      setOwnerError("Ukuran foto maksimal 10 MB.");
      return;
    }
    setOwnerError("");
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

    setOwnerError("");
    if (!navigator.mediaDevices?.getUserMedia) {
      setOwnerError("Browser ini tidak mendukung perekaman suara.");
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
        const file = new File([blob], `voice-nota.${ext}`, { type: finalType });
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
      setOwnerError("Izin mikrofon ditolak atau tidak tersedia.");
    }
  }

  async function handleOwnerSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (ownerLoading || isRecording) return;
    if (!ownerText.trim() && !imageFile && !audioFile) return;

    setOwnerLoading(true);
    setOwnerError("");
    setOwnerFeedback(null);

    const formData = new FormData();
    if (ownerText.trim()) formData.append("text", ownerText.trim());
    if (imageFile) formData.append("image", imageFile);
    if (audioFile) formData.append("audio", audioFile);

    try {
      const res = await fetch("/api/b2b/receipt", {
        method: "POST",
        body: formData,
      });
      const data = await res.json();

      if (!res.ok) {
        setOwnerError(data.error || "Gagal memproses nota.");
        return;
      }

      setOwnerText("");
      clearImage();
      clearAudio();

      if (data.status === "non_transaction") {
        setOwnerFeedback(data.reply);
        return;
      }

      const tx = data.transaction as BusinessTransaction;
      setTransactions((prev) => [tx, ...prev]);
      setOwnerFeedback(
        `${tx.type === "income" ? "Pemasukan" : "Pengeluaran"} "${
          tx.summary
        }" sebesar ${formatRupiah(tx.amount)} berhasil dicatat (${tx.category}).`
      );
    } catch {
      setOwnerError("Gagal terhubung ke server.");
    } finally {
      setOwnerLoading(false);
    }
  }

  async function handleSaveBusiness() {
    setSavingBiz(true);
    setSavedBizBadge(false);
    try {
      const res = await fetch("/api/b2b/business", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          business_name: business.business_name,
          niche: business.niche,
          open_hours: business.open_hours,
          catalog_prompt: business.catalog_prompt,
        }),
      });
      if (res.ok) {
        setSavedBizBadge(true);
        setTimeout(() => setSavedBizBadge(false), 2500);
      }
    } finally {
      setSavingBiz(false);
    }
  }

  async function handleCsSend(e: React.FormEvent) {
    e.preventDefault();
    const msg = csInput.trim();
    if (!msg || csLoading) return;

    setCsError("");
    setCsInput("");
    const userMsg = {
      id: crypto.randomUUID(),
      role: "customer" as const,
      text: msg,
    };
    const nextHistory = [...csMessages, userMsg];
    setCsMessages(nextHistory);
    setCsLoading(true);

    try {
      const res = await fetch("/api/b2b/cs-simulate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: msg,
          businessName: business.business_name,
          niche: business.niche,
          openHours: business.open_hours,
          catalogPrompt: business.catalog_prompt,
          history: csMessages.map((m) => ({ role: m.role, text: m.text })),
        }),
      });
      const data = await res.json();

      if (!res.ok) {
        setCsError(data.error || "Gagal membalas chat pelanggan.");
        return;
      }

      setCsMessages((prev) => [
        ...prev,
        {
          id: crypto.randomUUID(),
          role: "assistant",
          text: data.reply,
          bookingConfirmed: Boolean(data.bookingConfirmed),
        },
      ]);

      if (data.transaction) {
        setTransactions((prev) => [
          data.transaction as BusinessTransaction,
          ...prev,
        ]);
      }
    } catch {
      setCsError("Gagal terhubung ke server.");
    } finally {
      setCsLoading(false);
    }
  }

  async function handleDeleteTx(id: string) {
    setDeletingId(id);
    try {
      const res = await fetch(`/api/b2b/transactions/${id}`, {
        method: "DELETE",
      });
      if (res.ok) {
        setTransactions((prev) => prev.filter((item) => item.id !== id));
      }
    } finally {
      setDeletingId(null);
    }
  }

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
    router.refresh();
  }

  const canSendOwner =
    !ownerLoading &&
    !isRecording &&
    (ownerText.trim().length > 0 || Boolean(imageFile) || Boolean(audioFile));

  return (
    <div className="min-h-screen bg-[#F5F5F7] pb-20 text-[#1D1D1F]">
      {/* Apple Top Navigation */}
      <header className="sticky top-0 z-30 border-b border-black/[0.06] bg-white/80 backdrop-blur-xl">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-6">
          <div className="flex items-center gap-2.5">
            <div className="flex h-7 w-7 items-center justify-center rounded-full bg-[#1D1D1F] text-xs font-bold text-white">
              B
            </div>
            <span className="text-[17px] font-semibold tracking-tight">
              Beresin
            </span>
            <span className="hidden rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700 sm:inline-block">
              {business.niche}
            </span>
          </div>

          <div className="flex items-center gap-2.5">
            {!persisted && (
              <span className="hidden rounded-full bg-amber-50 px-2.5 py-1 text-[11px] font-medium text-amber-700 sm:inline-block">
                Mode Demo Sesi
              </span>
            )}
            <span className="hidden items-center gap-1 rounded-full border border-black/10 bg-[#F5F5F7] px-3 py-1.5 text-[11px] font-medium text-[#6E6E73] sm:inline-flex">
              WA Bot
              <span className="rounded-full bg-black/5 px-1.5 py-0.5 text-[9px] font-semibold uppercase">
                Soon
              </span>
            </span>
            <button
              onClick={handleLogout}
              className="inline-flex items-center gap-1 rounded-full border border-black/10 bg-white px-3 py-1.5 text-xs font-medium text-[#6E6E73] transition hover:text-[#1D1D1F]"
            >
              <LogOut className="h-3.5 w-3.5" />
              Keluar
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl space-y-6 px-6 pt-8">
        {/* Header Usaha */}
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
          <div>
            <p className="text-xs font-medium text-[#6E6E73]">
              2 Pintu, 1 Otak • {business.business_name}
            </p>
            <h1 className="mt-1 text-2xl font-semibold tracking-tight sm:text-3xl">
              Ringkasan Bisnis Hari Ini
            </h1>
          </div>

          {/* Apple Segmented Control */}
          <div className="inline-flex rounded-full border border-black/[0.06] bg-white p-1 shadow-sm">
            <button
              type="button"
              onClick={() => setActiveDoor("owner")}
              className={`inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-semibold transition ${
                activeDoor === "owner"
                  ? "bg-[#1D1D1F] text-white"
                  : "text-[#6E6E73] hover:text-[#1D1D1F]"
              }`}
            >
              <Receipt className="h-3.5 w-3.5" />
              Pintu Owner (#1 Nota)
            </button>
            <button
              type="button"
              onClick={() => setActiveDoor("customer")}
              className={`inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-semibold transition ${
                activeDoor === "customer"
                  ? "bg-[#1D1D1F] text-white"
                  : "text-[#6E6E73] hover:text-[#1D1D1F]"
              }`}
            >
              <Bot className="h-3.5 w-3.5" />
              Pintu Pelanggan (#2 CS)
            </button>
          </div>
        </div>

        {/* 4 Kartu Metrik Keuangan */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-[26px] border border-black/[0.06] bg-white p-5 shadow-[0_4px_20px_rgba(0,0,0,0.03)]">
            <div className="flex items-center justify-between text-xs text-[#6E6E73]">
              <span>Omzet Hari Ini</span>
              <ArrowUpRight className="h-4 w-4 text-emerald-600" />
            </div>
            <p className="mt-2 text-2xl font-bold tracking-tight text-emerald-600">
              {formatRupiah(totalIncome)}
            </p>
            <p className="mt-1 text-[11px] text-[#6E6E73]">
              Dari order CS &amp; pemasukan
            </p>
          </div>

          <div className="rounded-[26px] border border-black/[0.06] bg-white p-5 shadow-[0_4px_20px_rgba(0,0,0,0.03)]">
            <div className="flex items-center justify-between text-xs text-[#6E6E73]">
              <span>Pengeluaran Hari Ini</span>
              <ArrowDownRight className="h-4 w-4 text-rose-600" />
            </div>
            <p className="mt-2 text-2xl font-bold tracking-tight text-rose-600">
              {formatRupiah(totalExpense)}
            </p>
            <p className="mt-1 text-[11px] text-[#6E6E73]">
              Dari foto nota &amp; voice note
            </p>
          </div>

          <div className="rounded-[26px] border border-black/[0.06] bg-white p-5 shadow-[0_4px_20px_rgba(0,0,0,0.03)]">
            <div className="flex items-center justify-between text-xs text-[#6E6E73]">
              <span>Estimasi Untung Bersih</span>
              <TrendingUp className="h-4 w-4 text-indigo-600" />
            </div>
            <p
              className={`mt-2 text-2xl font-bold tracking-tight ${
                netProfit >= 0 ? "text-[#1D1D1F]" : "text-rose-600"
              }`}
            >
              {formatRupiah(netProfit)}
            </p>
            <p className="mt-1 text-[11px] text-[#6E6E73]">
              Omzet dikurangi pengeluaran
            </p>
          </div>

          <div className="rounded-[26px] border border-black/[0.06] bg-white p-5 shadow-[0_4px_20px_rgba(0,0,0,0.03)]">
            <div className="flex items-center justify-between text-xs text-[#6E6E73]">
              <span>Booking / Order CS</span>
              <Sparkles className="h-4 w-4 text-amber-500" />
            </div>
            <p className="mt-2 text-2xl font-bold tracking-tight">
              {bookingCount}
            </p>
            <p className="mt-1 text-[11px] text-[#6E6E73]">
              Otomatis tercatat dari chat CS
            </p>
          </div>
        </div>

        {/* WORKSPACE INTERAKTIF: PINTU OWNER (#1) ATAU PINTU PELANGGAN (#2) */}
        {activeDoor === "owner" ? (
          <section className="rounded-[28px] border border-black/[0.06] bg-white p-6 shadow-[0_4px_20px_rgba(0,0,0,0.03)]">
            <div className="flex items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-semibold tracking-tight">
                  Pintu Owner — Rekap Foto Nota &amp; Voice Note (#1)
                </h2>
                <p className="mt-0.5 text-xs text-[#6E6E73]">
                  Foto struk belanja, ketik transaksi, atau rekam voice note
                  (&ldquo;Beli bahan baku 250rb&rdquo;) — AI langsung catat ke
                  arus kas.
                </p>
              </div>
              <span className="hidden rounded-full bg-rose-50 px-3 py-1 text-[11px] font-medium text-rose-700 sm:inline-block">
                Back-Office AI
              </span>
            </div>

            {ownerFeedback && (
              <div className="mt-4 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs text-emerald-900">
                {ownerFeedback}
              </div>
            )}

            {ownerError && (
              <div className="mt-4 rounded-2xl border border-red-200 bg-red-50 px-4 py-2.5 text-xs text-red-700">
                {ownerError}
              </div>
            )}

            <form
              onSubmit={handleOwnerSubmit}
              className="mt-4 rounded-3xl border border-black/[0.07] bg-[#F5F5F7] p-2.5 transition focus-within:border-emerald-600/40 focus-within:bg-white"
            >
              {(imagePreview || audioPreview) && (
                <div className="mb-2.5 flex flex-wrap items-center gap-2 px-1.5 pt-1">
                  {imagePreview && (
                    <div className="relative h-14 w-14 overflow-hidden rounded-2xl border border-black/10 bg-white">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={imagePreview}
                        alt="Preview nota"
                        className="h-full w-full object-cover"
                      />
                      <button
                        type="button"
                        onClick={clearImage}
                        aria-label="Hapus foto"
                        className="absolute right-1 top-1 flex h-5 w-5 items-center justify-center rounded-full bg-black/70 text-white"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </div>
                  )}

                  {audioPreview && (
                    <div className="flex items-center gap-2 rounded-2xl border border-black/10 bg-white px-3 py-1.5 text-xs">
                      <audio
                        src={audioPreview}
                        controls
                        className="h-7 w-44 sm:w-56"
                      />
                      <span className="text-[11px] text-[#6E6E73]">
                        {formatDuration(audioDuration)}
                      </span>
                      <button
                        type="button"
                        onClick={clearAudio}
                        aria-label="Hapus voice note"
                        className="rounded-full p-1 text-[#6E6E73] hover:text-[#1D1D1F]"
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
                  disabled={ownerLoading || isRecording}
                  title="Foto atau unggah struk/nota"
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-[#6E6E73] transition hover:bg-black/[0.06] hover:text-[#1D1D1F] disabled:opacity-40"
                >
                  <Camera className="h-4 w-4" />
                </button>

                <button
                  type="button"
                  onClick={toggleRecording}
                  disabled={ownerLoading}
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
                    <span>
                      Merekam voice note… {formatDuration(recordingSeconds)}
                    </span>
                  </div>
                ) : (
                  <input
                    type="text"
                    value={ownerText}
                    onChange={(e) => setOwnerText(e.target.value)}
                    disabled={ownerLoading}
                    placeholder="Contoh: Beli bahan baku kopi & susu 250rb, atau Terima DP facial 100rb..."
                    className="w-full bg-transparent px-1 py-2 text-sm text-[#1D1D1F] placeholder:text-[#6E6E73]/75 focus:outline-none"
                  />
                )}

                <button
                  type="submit"
                  disabled={!canSendOwner}
                  aria-label="Catat transaksi"
                  className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full transition ${
                    canSendOwner
                      ? "bg-emerald-600 text-white hover:bg-emerald-700"
                      : "bg-black/10 text-[#6E6E73] opacity-60"
                  }`}
                >
                  {ownerLoading ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <ArrowUp className="h-4 w-4" />
                  )}
                </button>
              </div>
            </form>
          </section>
        ) : (
          <section className="grid gap-5 lg:grid-cols-12">
            {/* Kiri: Pengaturan Katalog Usaha (untuk Demo Niche / Outreach) */}
            <div className="rounded-[28px] border border-black/[0.06] bg-white p-6 shadow-[0_4px_20px_rgba(0,0,0,0.03)] lg:col-span-5">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-semibold">
                  Profil &amp; Harga Usaha
                </h2>
                <button
                  type="button"
                  onClick={handleSaveBusiness}
                  disabled={savingBiz}
                  className="inline-flex items-center gap-1.5 rounded-full bg-[#1D1D1F] px-3 py-1.5 text-[11px] font-semibold text-white transition hover:bg-black/80 disabled:opacity-60"
                >
                  {savingBiz ? (
                    <Loader2 className="h-3 w-3 animate-spin" />
                  ) : savedBizBadge ? (
                    <Check className="h-3 w-3 text-emerald-400" />
                  ) : (
                    <Save className="h-3 w-3" />
                  )}
                  {savedBizBadge ? "Tersimpan" : "Simpan"}
                </button>
              </div>

              {/* 1-Klik Preset Niche */}
              <div className="mt-3 flex flex-wrap gap-1.5">
                {NICHE_PRESETS.map((preset) => (
                  <button
                    key={preset.label}
                    type="button"
                    onClick={() => {
                      setBusiness((prev) => ({
                        ...prev,
                        business_name: preset.business_name,
                        niche: preset.niche,
                        open_hours: preset.open_hours,
                        catalog_prompt: preset.catalog_prompt,
                      }));
                      setCsMessages([
                        {
                          id: crypto.randomUUID(),
                          role: "assistant",
                          text: `Halo! Selamat datang di ${preset.business_name}. Ada layanan atau jadwal yang ingin Kakak tanyakan?`,
                        },
                      ]);
                    }}
                    className="rounded-full border border-black/10 bg-[#F5F5F7] px-3 py-1 text-[11px] font-medium text-[#1D1D1F] transition hover:bg-black/5"
                  >
                    {preset.label}
                  </button>
                ))}
              </div>

              <div className="mt-4 space-y-3 text-xs">
                <div>
                  <label className="mb-1 block font-medium text-[#6E6E73]">
                    Nama Usaha
                  </label>
                  <input
                    type="text"
                    value={business.business_name}
                    onChange={(e) =>
                      setBusiness((p) => ({
                        ...p,
                        business_name: e.target.value,
                      }))
                    }
                    className="w-full rounded-xl border border-black/10 bg-[#F5F5F7] px-3 py-2 outline-none focus:border-emerald-600 focus:bg-white"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-medium text-[#6E6E73]">
                    Daftar Layanan, Harga &amp; Jam Buka
                  </label>
                  <textarea
                    rows={7}
                    value={business.catalog_prompt}
                    onChange={(e) =>
                      setBusiness((p) => ({
                        ...p,
                        catalog_prompt: e.target.value,
                      }))
                    }
                    className="w-full rounded-xl border border-black/10 bg-[#F5F5F7] p-3 text-xs leading-relaxed outline-none focus:border-emerald-600 focus:bg-white"
                  />
                </div>
              </div>
            </div>

            {/* Kanan: Live Simulator Chat Pelanggan (#2) */}
            <div className="flex flex-col justify-between rounded-[28px] border border-black/[0.06] bg-white p-6 shadow-[0_4px_20px_rgba(0,0,0,0.03)] lg:col-span-7">
              <div>
                <div className="flex items-center justify-between border-b border-black/[0.06] pb-3">
                  <div>
                    <h2 className="text-base font-semibold">
                      Simulasi Chat Pelanggan (#2 CS 24 Jam)
                    </h2>
                    <p className="text-[11px] text-[#6E6E73]">
                      Coba chat seperti pelanggan. Jika deal/booking, nominal
                      otomatis masuk ke Omzet!
                    </p>
                  </div>
                  <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-[10px] font-semibold text-emerald-700">
                    ● Online
                  </span>
                </div>

                <div className="mt-4 max-h-72 space-y-2.5 overflow-y-auto pr-1">
                  {csMessages.map((m) => (
                    <div
                      key={m.id}
                      className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed ${
                        m.role === "customer"
                          ? "ml-auto rounded-tr-sm bg-[#1D1D1F] text-white"
                          : "rounded-tl-sm border border-black/[0.05] bg-[#F5F5F7] text-[#1D1D1F]"
                      }`}
                    >
                      <p>{m.text}</p>
                      {m.bookingConfirmed && (
                        <span className="mt-2 inline-block rounded-full bg-emerald-600 px-2.5 py-0.5 text-[10px] font-semibold text-white">
                          ✓ Booking tercatat ke Omzet!
                        </span>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              <div className="mt-4">
                {csError && (
                  <p className="mb-2 text-xs text-red-600">{csError}</p>
                )}
                <form
                  onSubmit={handleCsSend}
                  className="flex items-center gap-2 rounded-full border border-black/[0.08] bg-[#F5F5F7] p-1.5 focus-within:bg-white"
                >
                  <input
                    type="text"
                    value={csInput}
                    onChange={(e) => setCsInput(e.target.value)}
                    disabled={csLoading}
                    placeholder="Contoh: Kak, facial detox berapa? Mau booking jam 16:30 atas nama Rina..."
                    className="w-full bg-transparent px-3 py-1.5 text-xs outline-none"
                  />
                  <button
                    type="submit"
                    disabled={csLoading || !csInput.trim()}
                    className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-emerald-600 text-white transition hover:bg-emerald-700 disabled:opacity-50"
                  >
                    {csLoading ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <ArrowUp className="h-3.5 w-3.5" />
                    )}
                  </button>
                </form>
              </div>
            </div>
          </section>
        )}

        {/* GRAFIK 7 HARI + REKAP TUTUP TOKO 21:00 */}
        <div className="grid gap-5 lg:grid-cols-12">
          <div className="rounded-[28px] border border-black/[0.06] bg-white p-6 shadow-[0_4px_20px_rgba(0,0,0,0.03)] lg:col-span-7">
            <h2 className="text-base font-semibold">
              Tren Omzet 7 Hari Terakhir
            </h2>
            <div className="mt-6 grid h-40 grid-cols-7 items-end gap-3">
              {last7Dates.map((d) => {
                const dayIncome = transactions
                  .filter((t) => t.tx_date === d && t.type === "income")
                  .reduce((s, t) => s + Number(t.amount || 0), 0);
                const maxRef = Math.max(500000, totalIncome);
                const heightPct = Math.min(
                  100,
                  Math.max(6, Math.round((dayIncome / maxRef) * 100))
                );
                const isToday = d === todayDate;

                return (
                  <div key={d} className="flex flex-col items-center gap-2">
                    <span className="text-[10px] font-medium text-[#6E6E73]">
                      {dayIncome > 0 ? `${Math.round(dayIncome / 1000)}rb` : "-"}
                    </span>
                    <div className="flex h-24 w-full items-end justify-center rounded-xl bg-[#F5F5F7] p-1">
                      <div
                        className={`w-full rounded-lg transition-all ${
                          isToday ? "bg-emerald-500" : "bg-emerald-500/40"
                        }`}
                        style={{ height: `${dayIncome > 0 ? heightPct : 6}%` }}
                      />
                    </div>
                    <span className="text-[10px] font-medium text-[#6E6E73]">
                      {d.slice(5)}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="flex flex-col justify-between rounded-[28px] border border-black/[0.06] bg-[#1D1D1F] p-6 text-white shadow-[0_4px_20px_rgba(0,0,0,0.06)] lg:col-span-5">
            <div>
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-zinc-400">
                  Preview Laporan Otomatis
                </span>
                <Moon className="h-4 w-4 text-emerald-400" />
              </div>
              <h2 className="mt-1 text-base font-semibold">
                Rekap Tutup Toko • 21:00 WIB
              </h2>
              <div className="mt-4 rounded-2xl bg-white/10 p-4 text-xs leading-relaxed text-zinc-200">
                🌙 <b>{business.business_name}</b> hari ini:
                <br />• Booking/Order CS: <b>{bookingCount} transaksi</b>
                <br />• Omzet Masuk: <b>{formatRupiah(totalIncome)}</b>
                <br />• Pengeluaran Nota: <b>{formatRupiah(totalExpense)}</b>
                <br />• Estimasi Untung Bersih:{" "}
                <b className="text-emerald-400">{formatRupiah(netProfit)}</b>
              </div>
            </div>
            <p className="mt-3 text-[11px] text-zinc-400">
              Dikirim otomatis setiap malam ke owner agar arus kas selalu
              terkontrol.
            </p>
          </div>
        </div>

        {/* DAFTAR TRANSAKSI & BOOKING HARI INI */}
        <div className="rounded-[28px] border border-black/[0.06] bg-white p-6 shadow-[0_4px_20px_rgba(0,0,0,0.03)]">
          <h2 className="text-base font-semibold">
            Catatan Transaksi &amp; Booking Hari Ini
          </h2>

          {todayTx.length === 0 ? (
            <div className="mt-4 rounded-2xl bg-[#F5F5F7] p-8 text-center">
              <p className="text-sm font-medium text-[#1D1D1F]">
                Belum ada transaksi atau booking hari ini.
              </p>
              <p className="mt-1 text-xs text-[#6E6E73]">
                Coba foto struk belanja di <b>Pintu Owner</b> atau simulasikan
                booking pelanggan di <b>Pintu Pelanggan</b>.
              </p>
            </div>
          ) : (
            <div className="mt-4 divide-y divide-black/[0.05]">
              {todayTx.map((tx) => (
                <div
                  key={tx.id}
                  className="flex items-center justify-between gap-4 py-4"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                          tx.type === "income"
                            ? "bg-emerald-50 text-emerald-700"
                            : "bg-rose-50 text-rose-700"
                        }`}
                      >
                        {tx.type === "income" ? "Pemasukan" : "Pengeluaran"}
                      </span>
                      <span className="text-[11px] text-[#6E6E73]">
                        {tx.category}
                      </span>
                    </div>
                    <p className="mt-1 text-sm font-semibold">{tx.summary}</p>
                    {tx.customer_name && (
                      <p className="mt-0.5 text-xs text-[#6E6E73]">
                        Pelanggan: {tx.customer_name}{" "}
                        {tx.booking_time ? `• ${tx.booking_time}` : ""}
                      </p>
                    )}
                  </div>

                  <div className="flex items-center gap-3">
                    <span
                      className={`text-sm font-bold ${
                        tx.type === "income"
                          ? "text-emerald-600"
                          : "text-rose-600"
                      }`}
                    >
                      {tx.type === "income" ? "+" : "-"}
                      {formatRupiah(tx.amount)}
                    </span>

                    <button
                      onClick={() => handleDeleteTx(tx.id)}
                      disabled={deletingId === tx.id}
                      aria-label="Hapus transaksi"
                      className="rounded-full p-2 text-[#6E6E73] transition hover:bg-red-50 hover:text-red-600 disabled:opacity-50"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </main>
    </div>
  );
}

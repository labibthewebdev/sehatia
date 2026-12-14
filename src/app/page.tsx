import Link from "next/link";
import {
  ArrowRight,
  Bot,
  Camera,
  Check,
  Clock,
  FileSpreadsheet,
  MessageCircle,
  Mic,
  Receipt,
  Scissors,
  Sparkles,
  Store,
  TrendingUp,
} from "lucide-react";

export default function LandingPage() {
  const tgUsername = (
    process.env.NEXT_PUBLIC_TELEGRAM_BOT_USERNAME || ""
  ).replace(/^@/, "");
  const tgStartLink = tgUsername ? `https://t.me/${tgUsername}` : null;

  return (
    <div className="min-h-screen bg-[#F5F5F7] text-[#1D1D1F]">
      {/* Frosted Glass Navbar ala Apple */}
      <header className="sticky top-0 z-40 border-b border-black/[0.06] bg-white/80 backdrop-blur-xl">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-6">
          <div className="flex items-center gap-2.5">
            <div className="flex h-7 w-7 items-center justify-center rounded-full bg-[#1D1D1F] text-xs font-bold text-white shadow-sm">
              B
            </div>
            <span className="text-[17px] font-semibold tracking-tight">
              Beresin
            </span>
            <span className="hidden rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700 sm:inline-block">
              UMKM AI
            </span>
          </div>

          <nav className="hidden items-center gap-7 text-xs font-medium text-[#6E6E73] md:flex">
            <a href="#konsep" className="transition hover:text-[#1D1D1F]">
              2 Pintu, 1 Otak
            </a>
            <a href="#niche" className="transition hover:text-[#1D1D1F]">
              Cocok Untuk
            </a>
            <a href="#harga" className="transition hover:text-[#1D1D1F]">
              Paket Harga
            </a>
          </nav>

          <div className="flex items-center gap-3">
            <Link
              href="/login"
              className="text-xs font-medium text-[#6E6E73] transition hover:text-[#1D1D1F] sm:text-sm"
            >
              Masuk
            </Link>
            <a
              href="/api/auth/demo"
              className="rounded-full bg-[#1D1D1F] px-4 py-1.5 text-xs font-medium text-white transition hover:bg-black/80"
            >
              Coba Demo Live
            </a>
          </div>
        </div>
      </header>

      <main className="overflow-hidden">
        {/* BAND 1: HERO — Apple Dark Editorial Showcase */}
        <section className="relative border-b border-black/[0.08] bg-[#0B0D10] pb-20 pt-14 text-white sm:pt-20">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -left-24 top-8 h-[400px] w-[400px] rounded-full bg-[radial-gradient(circle,rgba(16,185,129,0.2),transparent_70%)] blur-3xl"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-24 top-20 h-[420px] w-[420px] rounded-full bg-[radial-gradient(circle,rgba(99,102,241,0.18),transparent_70%)] blur-3xl"
          />

          <div className="relative z-10 mx-auto max-w-6xl px-6">
            <div className="mx-auto max-w-3xl text-center">
              <div className="mb-5 inline-flex flex-wrap items-center justify-center gap-2 rounded-full border border-white/15 bg-white/10 px-4 py-1.5 text-xs font-medium text-white backdrop-blur-md">
                <Sparkles className="h-3.5 w-3.5 text-emerald-400" />
                <span>2 Pintu, 1 Otak • Asisten Bisnis UMKM</span>
              </div>

              <h1 className="text-4xl font-semibold tracking-tight text-white sm:text-6xl sm:leading-[1.06]">
                Chat pelanggan terbalas.
                <br />
                <span className="bg-gradient-to-r from-emerald-300 via-teal-200 to-indigo-300 bg-clip-text text-transparent">
                  Nota belanja langsung rapi.
                </span>
              </h1>

              <p className="mx-auto mt-6 max-w-2xl text-base leading-relaxed text-zinc-300 sm:text-lg">
                Satu asisten AI untuk urus depan dan belakang usahamu. Balas
                chat &amp; booking 24 jam, lalu foto struk belanja atau kirim
                voice note—omzet dan laba bersih langsung terlihat tiap malam.
              </p>

              <div className="mt-9 flex flex-col items-center justify-center gap-3 sm:flex-row">
                <a
                  href="/api/auth/demo"
                  className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-emerald-500 px-7 py-3.5 text-sm font-semibold text-slate-950 shadow-[0_10px_24px_rgba(16,185,129,0.35)] transition hover:bg-emerald-400 sm:w-auto"
                >
                  <Sparkles className="h-4 w-4" />
                  Coba Demo Live (Tanpa Daftar)
                </a>

                {tgStartLink ? (
                  <a
                    href={tgStartLink}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex w-full items-center justify-center gap-1.5 rounded-full border border-white/20 bg-white/95 px-7 py-3.5 text-sm font-medium text-[#1D1D1F] shadow-sm transition hover:bg-white sm:w-auto"
                  >
                    <MessageCircle className="h-4 w-4 text-emerald-600" />
                    Buka Bot Telegram
                  </a>
                ) : (
                  <a
                    href="#harga"
                    className="inline-flex w-full items-center justify-center gap-1.5 rounded-full border border-white/20 bg-white/95 px-7 py-3.5 text-sm font-medium text-[#1D1D1F] shadow-sm transition hover:bg-white sm:w-auto"
                  >
                    Lihat Paket Harga
                    <ArrowRight className="h-4 w-4 text-[#6E6E73]" />
                  </a>
                )}
              </div>

              <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5 text-[11px] font-medium text-zinc-200">
                <span className="rounded-full border border-white/15 bg-white/10 px-3.5 py-1 backdrop-blur-md">
                  ✓ Terima beres sesuai daftar harga tokomu
                </span>
                <span className="rounded-full border border-white/15 bg-white/10 px-3.5 py-1 backdrop-blur-md">
                  ✓ Foto nota &amp; voice note pengeluaran
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/10 px-3.5 py-1 text-zinc-300 backdrop-blur-md">
                  WhatsApp Bot
                  <span className="rounded-full bg-emerald-500/20 px-2 py-0.5 text-[10px] font-semibold uppercase text-emerald-300">
                    Soon
                  </span>
                </span>
              </div>
            </div>

            {/* 3-COLUMN VISUAL SHOWCASE: PINTU PELANGGAN + OTAK LABA + PINTU OWNER */}
            <div className="mt-14 grid items-stretch gap-6 lg:grid-cols-12">
              {/* Left Card: Pintu Pelanggan (#2) */}
              <div className="flex flex-col justify-between rounded-[32px] border border-white/10 bg-white p-6 text-[#1D1D1F] shadow-[0_16px_44px_rgba(0,0,0,0.2)] lg:col-span-4">
                <div>
                  <div className="flex items-center justify-between border-b border-black/[0.06] pb-3.5">
                    <div className="flex items-center gap-2.5">
                      <div className="flex h-8 w-8 items-center justify-center rounded-full bg-indigo-600 text-white">
                        <Bot className="h-4 w-4" />
                      </div>
                      <div>
                        <p className="text-xs font-semibold">
                          Pintu Pelanggan (#2)
                        </p>
                        <p className="text-[11px] text-emerald-600">
                          ● CS &amp; Booking 24 Jam
                        </p>
                      </div>
                    </div>
                    <span className="rounded-full bg-[#F5F5F7] px-2.5 py-1 text-[10px] font-semibold text-[#6E6E73]">
                      23:04 WIB
                    </span>
                  </div>

                  <div className="ml-auto mt-4 max-w-[85%] rounded-2xl rounded-tr-sm bg-[#1D1D1F] px-3.5 py-2.5 text-xs text-white">
                    Kak, Facial Detox besok jam 16:30 masih ada slot? Berapa ya?
                  </div>

                  <div className="mt-3 max-w-[92%] rounded-2xl rounded-tl-sm border border-black/[0.05] bg-[#F5F5F7] p-3.5 text-xs leading-relaxed">
                    <p>
                      Halo Kak! Masih tersedia besok jam <b>16:30 WIB</b>.
                      Facial Detox Glow Rp185.000 (60 menit). Mau saya kunci
                      jadwalnya atas nama siapa?
                    </p>
                  </div>

                  <div className="ml-auto mt-3 max-w-[75%] rounded-2xl rounded-tr-sm bg-[#1D1D1F] px-3.5 py-2 text-xs text-white">
                    Atas nama Rina ya kak, deal!
                  </div>
                </div>

                <div className="mt-4 flex items-center justify-between rounded-2xl bg-emerald-50 px-3.5 py-2.5 text-xs">
                  <span className="font-semibold text-emerald-800">
                    ✓ Booking masuk ke Omzet
                  </span>
                  <span className="font-bold text-emerald-700">+Rp185.000</span>
                </div>
              </div>

              {/* Center Card: Otak Laba Bersih & Rekap Tutup Toko */}
              <div className="flex flex-col justify-between rounded-[36px] border border-white/15 bg-gradient-to-b from-[#171B21] to-[#111418] p-6 text-white shadow-[0_22px_54px_rgba(0,0,0,0.35)] lg:col-span-4">
                <div>
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-xs font-medium text-zinc-400">
                        Otak Laba Bersih
                      </p>
                      <h3 className="text-base font-semibold">
                        Rekap Tutup Toko • 21:00
                      </h3>
                    </div>
                    <div className="flex h-9 w-9 items-center justify-center rounded-2xl bg-emerald-500/20 text-emerald-400">
                      <TrendingUp className="h-4 w-4" />
                    </div>
                  </div>

                  <div className="mt-6 rounded-3xl border border-white/10 bg-white/[0.05] p-5">
                    <p className="text-[11px] font-medium text-zinc-400">
                      Estimasi Untung Bersih Hari Ini
                    </p>
                    <p className="mt-1 text-3xl font-bold tracking-tight text-emerald-400">
                      Rp1.030.000
                    </p>

                    <div className="mt-4 space-y-2.5 text-xs">
                      <div className="flex items-center justify-between">
                        <span className="text-zinc-300">
                          Omzet (dari CS &amp; Kasir)
                        </span>
                        <span className="font-semibold text-white">
                          +Rp1.450.000
                        </span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-zinc-300">
                          Pengeluaran (dari Foto Nota)
                        </span>
                        <span className="font-semibold text-rose-400">
                          -Rp420.000
                        </span>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="mt-5 rounded-2xl border border-emerald-500/25 bg-emerald-500/10 px-4 py-3 text-xs leading-relaxed text-emerald-200">
                  🌙 <b>Laporan Otomatis:</b> 18 chat dilayani, 5 booking
                  masuk, nota belanja sudah terekap rapi.
                </div>
              </div>

              {/* Right Card: Pintu Owner (#1) */}
              <div className="flex flex-col justify-between rounded-[32px] border border-white/10 bg-white p-6 text-[#1D1D1F] shadow-[0_16px_44px_rgba(0,0,0,0.2)] lg:col-span-4">
                <div>
                  <div className="flex items-center justify-between border-b border-black/[0.06] pb-3.5">
                    <div className="flex items-center gap-2.5">
                      <div className="flex h-8 w-8 items-center justify-center rounded-full bg-rose-600 text-white">
                        <Receipt className="h-4 w-4" />
                      </div>
                      <div>
                        <p className="text-xs font-semibold">
                          Pintu Owner (#1)
                        </p>
                        <p className="text-[11px] text-[#6E6E73]">
                          Foto Nota &amp; Voice Note
                        </p>
                      </div>
                    </div>
                    <span className="rounded-full bg-[#F5F5F7] px-2.5 py-1 text-[10px] font-semibold text-[#6E6E73]">
                      Back-Office
                    </span>
                  </div>

                  <div className="mt-4 space-y-2.5">
                    <div className="ml-auto flex w-fit items-center gap-2 rounded-2xl rounded-tr-sm bg-[#1D1D1F] px-3.5 py-2.5 text-xs text-white">
                      <Camera className="h-3.5 w-3.5 text-emerald-400" />
                      <span>Foto Struk Belanja Bahan</span>
                    </div>

                    <div className="ml-auto flex w-fit items-center gap-2 rounded-2xl rounded-tr-sm bg-[#1D1D1F] px-3.5 py-2.5 text-xs text-white">
                      <Mic className="h-3.5 w-3.5 text-rose-400" />
                      <span>&ldquo;Beli serum &amp; kapas 250rb&rdquo;</span>
                    </div>

                    <div className="rounded-2xl rounded-tl-sm border border-black/[0.05] bg-[#F5F5F7] p-3.5 text-xs">
                      <p className="font-semibold text-[#1D1D1F]">
                        🧾 Pengeluaran Tercatat
                      </p>
                      <p className="mt-1 text-[#6E6E73]">
                        Kategori: <b>Bahan Baku</b> • Serum &amp; Kapas Klinik
                      </p>
                    </div>
                  </div>
                </div>

                <div className="mt-4 flex items-center justify-between rounded-2xl bg-rose-50 px-3.5 py-2.5 text-xs">
                  <span className="font-semibold text-rose-800">
                    Masuk Arus Kas Keluar
                  </span>
                  <span className="font-bold text-rose-700">-Rp250.000</span>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* BAND 2: NICHE UMKM */}
        <section id="niche" className="bg-white py-20">
          <div className="mx-auto max-w-6xl px-6">
            <div className="mb-10 max-w-2xl">
              <span className="inline-block rounded-full bg-emerald-600/10 px-3 py-1 text-xs font-semibold text-emerald-700">
                Terima Beres Sesuai Usaha
              </span>
              <h2 className="mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">
                Dirancang khusus untuk UMKM yang tidak mau ribet setting.
              </h2>
            </div>

            <div className="grid gap-5 md:grid-cols-3">
              <div className="rounded-[28px] border border-black/[0.07] bg-[#F5F5F7] p-7">
                <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-2xl bg-white text-emerald-600 shadow-sm">
                  <Sparkles className="h-5 w-5" />
                </div>
                <h3 className="text-lg font-semibold">Klinik &amp; Kecantikan</h3>
                <p className="mt-2 text-sm leading-relaxed text-[#6E6E73]">
                  Jawab pertanyaan treatment &amp; harga 24 jam, catat jadwal
                  booking pasien, lalu foto nota pembelian obat/skincare.
                </p>
              </div>

              <div className="rounded-[28px] border border-black/[0.07] bg-[#F5F5F7] p-7">
                <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-2xl bg-white text-indigo-600 shadow-sm">
                  <Scissors className="h-5 w-5" />
                </div>
                <h3 className="text-lg font-semibold">Barbershop &amp; Salon</h3>
                <p className="mt-2 text-sm leading-relaxed text-[#6E6E73]">
                  Pelanggan pilih layanan &amp; jam potong rambut otomatis.
                  Owner tinggal catat omzet harian dan biaya operasional lewat
                  suara.
                </p>
              </div>

              <div className="rounded-[28px] border border-black/[0.07] bg-[#F5F5F7] p-7">
                <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-2xl bg-white text-amber-600 shadow-sm">
                  <Store className="h-5 w-5" />
                </div>
                <h3 className="text-lg font-semibold">
                  Kuliner, Katering &amp; Toko
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-[#6E6E73]">
                  Terima order menu otomatis dan foto semua struk belanja pasar
                  agar untung bersih harian tidak tercampur uang pribadi.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* BAND 3: ALUR 2 PINTU 1 OTAK */}
        <section id="konsep" className="bg-[#141619] py-20 text-white">
          <div className="mx-auto max-w-6xl px-6">
            <div className="mb-10 max-w-2xl">
              <span className="inline-block rounded-full border border-emerald-400/25 bg-emerald-500/10 px-3 py-1 text-xs font-semibold text-emerald-300">
                Kenapa Beresin Berbeda
              </span>
              <h2 className="mt-2.5 text-3xl font-semibold tracking-tight sm:text-4xl">
                Bukan sekadar chatbot. Depan dan belakang langsung tersambung.
              </h2>
            </div>

            <div className="grid gap-5 sm:grid-cols-3">
              <div className="rounded-[28px] border border-white/10 bg-[#1F2329] p-7">
                <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-2xl bg-indigo-500/20 text-indigo-300">
                  <Clock className="h-5 w-5" />
                </div>
                <h3 className="text-lg font-semibold">1. CS Aktif 24 Jam</h3>
                <p className="mt-2 text-sm leading-relaxed text-zinc-300">
                  Tidak ada lagi calon pembeli yang kabur karena chat malam baru
                  dibalas keesokan paginya.
                </p>
              </div>

              <div className="rounded-[28px] border border-white/10 bg-[#1F2329] p-7">
                <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-2xl bg-emerald-500/20 text-emerald-300">
                  <Camera className="h-5 w-5" />
                </div>
                <h3 className="text-lg font-semibold">
                  2. Foto Nota &amp; Voice Note
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-zinc-300">
                  Owner tidak perlu mengetik rumus Excel. Cukup foto struk atau
                  ucapkan pengeluarannya lewat suara.
                </p>
              </div>

              <div className="rounded-[28px] border border-white/10 bg-[#1F2329] p-7">
                <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-2xl bg-amber-500/20 text-amber-300">
                  <FileSpreadsheet className="h-5 w-5" />
                </div>
                <h3 className="text-lg font-semibold">
                  3. Laba Bersih Real-Time
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-zinc-300">
                  Pemasukan dari order CS dan pengeluaran dari nota langsung
                  terhitung menjadi laporan laba bersih harian.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* BAND 4: ANCHOR PRICING (RAPI, LARIS, LENGKAP) */}
        <section id="harga" className="bg-[#F5F5F7] py-24">
          <div className="mx-auto max-w-6xl px-6">
            <div className="mx-auto mb-12 max-w-2xl text-center">
              <span className="inline-block rounded-full bg-emerald-600/10 px-3 py-1 text-xs font-semibold text-emerald-700">
                Paket Berlangganan UMKM
              </span>
              <h2 className="mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">
                Lebih hemat dari gaji 1 admin, kerja 24 jam nonstop.
              </h2>
            </div>

            <div className="grid gap-6 md:grid-cols-3">
              {/* Paket Rapi */}
              <div className="flex flex-col justify-between rounded-[32px] border border-black/[0.07] bg-white p-8 shadow-[0_6px_24px_rgba(0,0,0,0.03)]">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wide text-[#6E6E73]">
                    Paket Rapi (#1)
                  </p>
                  <h3 className="mt-2 text-3xl font-bold tracking-tight">
                    Rp149.000
                    <span className="text-xs font-normal text-[#6E6E73]">
                      /bln
                    </span>
                  </h3>
                  <p className="mt-2 text-xs text-[#6E6E73]">
                    Khusus Back-Office: rapikan pembukuan &amp; nota usaha.
                  </p>
                  <ul className="mt-6 space-y-3 text-xs text-[#1D1D1F]">
                    <li className="flex items-center gap-2">
                      <Check className="h-4 w-4 text-emerald-600" />
                      Foto struk/nota belanja otomatis tercatat
                    </li>
                    <li className="flex items-center gap-2">
                      <Check className="h-4 w-4 text-emerald-600" />
                      Input transaksi lewat teks &amp; voice note
                    </li>
                    <li className="flex items-center gap-2">
                      <Check className="h-4 w-4 text-emerald-600" />
                      Dashboard arus kas &amp; grafik 7 hari
                    </li>
                  </ul>
                </div>
                <a
                  href="/api/auth/demo"
                  className="mt-8 block w-full rounded-full border border-black/15 py-3 text-center text-xs font-semibold text-[#1D1D1F] transition hover:bg-[#F5F5F7]"
                >
                  Coba Demo Dulu
                </a>
              </div>

              {/* Paket Laris */}
              <div className="flex flex-col justify-between rounded-[32px] border border-black/[0.07] bg-white p-8 shadow-[0_6px_24px_rgba(0,0,0,0.03)]">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wide text-[#6E6E73]">
                    Paket Laris (#2)
                  </p>
                  <h3 className="mt-2 text-3xl font-bold tracking-tight">
                    Rp249.000
                    <span className="text-xs font-normal text-[#6E6E73]">
                      /bln
                    </span>
                  </h3>
                  <p className="mt-2 text-xs text-[#6E6E73]">
                    Khusus Front-Office: layani pelanggan &amp; booking 24 jam.
                  </p>
                  <ul className="mt-6 space-y-3 text-xs text-[#1D1D1F]">
                    <li className="flex items-center gap-2">
                      <Check className="h-4 w-4 text-emerald-600" />
                      Asisten CS AI sesuai daftar harga &amp; SOP toko
                    </li>
                    <li className="flex items-center gap-2">
                      <Check className="h-4 w-4 text-emerald-600" />
                      Pencatatan booking &amp; order otomatis
                    </li>
                    <li className="flex items-center gap-2">
                      <Check className="h-4 w-4 text-emerald-600" />
                      Setup awal dibantu sampai siap pakai
                    </li>
                  </ul>
                </div>
                <a
                  href="/api/auth/demo"
                  className="mt-8 block w-full rounded-full border border-black/15 py-3 text-center text-xs font-semibold text-[#1D1D1F] transition hover:bg-[#F5F5F7]"
                >
                  Coba Simulasi CS
                </a>
              </div>

              {/* Paket Lengkap (Best Value) */}
              <div className="flex flex-col justify-between rounded-[32px] border-2 border-emerald-500 bg-[#1D1D1F] p-8 text-white shadow-[0_20px_48px_rgba(0,0,0,0.12)]">
                <div>
                  <div className="flex items-center justify-between">
                    <p className="text-xs font-semibold uppercase tracking-wide text-emerald-400">
                      Paket Lengkap
                    </p>
                    <span className="rounded-full bg-emerald-500 px-2.5 py-0.5 text-[10px] font-bold text-slate-950">
                      BEST VALUE
                    </span>
                  </div>
                  <h3 className="mt-2 text-3xl font-bold tracking-tight">
                    Rp349.000
                    <span className="text-xs font-normal text-zinc-400">
                      /bln
                    </span>
                  </h3>
                  <p className="mt-2 text-xs text-zinc-300">
                    Gabungan #1 + #2: Depan &amp; Belakang langsung tersambung.
                  </p>
                  <ul className="mt-6 space-y-3 text-xs text-zinc-100">
                    <li className="flex items-center gap-2">
                      <Check className="h-4 w-4 text-emerald-400" />
                      Semua fitur Paket Rapi + Paket Laris
                    </li>
                    <li className="flex items-center gap-2">
                      <Check className="h-4 w-4 text-emerald-400" />
                      Booking CS otomatis masuk ke laporan Omzet
                    </li>
                    <li className="flex items-center gap-2">
                      <Check className="h-4 w-4 text-emerald-400" />
                      Laporan Laba Bersih &amp; Rekap Tutup Toko 21:00
                    </li>
                  </ul>
                </div>
                <a
                  href="/api/auth/demo"
                  className="mt-8 block w-full rounded-full bg-emerald-500 py-3.5 text-center text-xs font-semibold text-slate-950 transition hover:bg-emerald-400"
                >
                  Coba Demo Lengkap Sekarang
                </a>
              </div>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}

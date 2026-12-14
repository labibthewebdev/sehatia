import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Beresin — Asisten Bisnis AI untuk UMKM (CS 24 Jam & Rekap Nota)",
  description:
    "Satu asisten AI untuk urus depan & belakang usahamu: balas chat & booking pelanggan 24 jam, lalu foto nota belanja langsung jadi laporan untung-rugi.",
  manifest: "/manifest.json",
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "Beresin",
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="id" className="scroll-smooth">
      <body className="min-h-screen bg-[#F5F5F7] text-[#1D1D1F] selection:bg-emerald-500/20">
        {children}
      </body>
    </html>
  );
}

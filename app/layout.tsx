import type { Metadata } from "next";
import Link from "next/link";
import { Plus_Jakarta_Sans, Geist_Mono } from "next/font/google";
import "./globals.css";

const jakartaSans = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-jakarta-sans",
});

const geistMono = Geist_Mono({
  subsets: ["latin"],
  variable: "--font-geist-mono",
});

export const metadata: Metadata = {
  title: "LaporKu — Sistem Pelaporan Fasilitas & Sarpras Sekolah",
  description:
    "Portal pelaporan kerusakan fasilitas sekolah dengan kode unik, dukungan prioritas, pelacakan status, dan panel pengelolaan admin.",
};

const navLinks = [
  { href: "/", label: "Beranda" },
  { href: "/laporan", label: "Daftar Laporan" },
  { href: "/lacak", label: "Lacak Kode" },
];

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="id" className={`${jakartaSans.variable} ${geistMono.variable}`}>
      <body className="min-h-screen bg-[#fcf7f9] font-sans text-slate-900 antialiased selection:bg-rose-200 selection:text-rose-950">
        <div className="flex min-h-screen flex-col">
          {/* Header Bernuansa Pink Pastel dengan Aksen Gradasi */}
          <header className="sticky top-0 z-30 border-b border-pink-300/90 bg-gradient-to-r from-pink-100 via-rose-100/90 to-pink-200/80 shadow-xs backdrop-blur-md">
            <div className="flex h-16 w-full items-center justify-between gap-4 px-4 sm:px-6">
              {/* Brand & Navigasi Rapat ke Kiri */}
              <div className="flex items-center gap-6 lg:gap-8">
                <Link
                  href="/"
                  className="group flex shrink-0 items-center gap-3 whitespace-nowrap"
                >
                  <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-pink-300 bg-gradient-to-br from-pink-500 to-rose-600 text-sm font-extrabold text-white shadow-xs transition group-hover:scale-[1.02]">
                    LK
                  </span>
                  <div className="leading-tight">
                    <span className="block text-base font-extrabold tracking-tight text-rose-950">
                      LaporKu
                    </span>
                    <span className="hidden text-[11px] font-semibold text-pink-800/85 sm:block">
                      Fasilitas &amp; Sarpras Sekolah
                    </span>
                  </div>
                </Link>

                <nav
                  aria-label="Navigasi utama"
                  className="hidden items-center gap-1 md:flex"
                >
                  {navLinks.map((item) => (
                    <Link
                      key={item.href}
                      href={item.href}
                      className="whitespace-nowrap rounded-xl px-3.5 py-2 text-sm font-semibold text-rose-950/80 transition hover:bg-white/75 hover:text-pink-800"
                    >
                      {item.label}
                    </Link>
                  ))}
                </nav>
              </div>

              {/* Tombol Aksi */}
              <div className="flex shrink-0 items-center gap-2">
                <Link
                  href="/lapor"
                  className="whitespace-nowrap rounded-xl bg-gradient-to-r from-pink-600 to-rose-600 px-3.5 py-2 text-xs font-bold text-white shadow-xs transition hover:from-pink-700 hover:to-rose-700 sm:px-4 sm:text-sm"
                >
                  + Buat Laporan
                </Link>
                <Link
                  href="/admin"
                  className="whitespace-nowrap rounded-xl border border-pink-300 bg-white/85 px-3.5 py-2 text-xs font-semibold text-rose-950 transition hover:border-pink-400 hover:bg-white sm:text-sm"
                >
                  Panel Admin
                </Link>
              </div>
            </div>

            {/* Navigasi Khusus Layar HP Kecil (< md) */}
            <div className="flex items-center gap-1.5 border-t border-pink-200/80 bg-pink-100/75 px-4 py-1.5 md:hidden">
              {navLinks.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  className="whitespace-nowrap rounded-lg px-3 py-1 text-xs font-semibold text-rose-950/80 transition hover:bg-white/80 hover:text-pink-800"
                >
                  {item.label}
                </Link>
              ))}
            </div>
          </header>

          {/* Konten Utama */}
          <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6 sm:py-8">
            {children}
          </main>

          {/* Footer Bersih */}
          <footer className="border-t border-pink-200/80 bg-gradient-to-r from-pink-50/90 via-rose-50/80 to-pink-100/70">
            <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-2 px-4 py-5 text-xs text-rose-950/70 sm:flex-row sm:px-6">
              <p className="font-medium text-rose-950/80">
                LaporKu • Sistem Pelaporan Fasilitas &amp; Sarpras Sekolah
              </p>
              <div className="flex flex-wrap items-center gap-4">
                <Link
                  href="/laporan"
                  className="whitespace-nowrap transition hover:text-pink-700 hover:underline"
                >
                  Daftar Laporan
                </Link>
                <Link
                  href="/lacak"
                  className="whitespace-nowrap transition hover:text-pink-700 hover:underline"
                >
                  Lacak Kode
                </Link>
                <Link
                  href="/login"
                  className="whitespace-nowrap transition hover:text-pink-700 hover:underline"
                >
                  Login Petugas
                </Link>
              </div>
            </div>
          </footer>
        </div>
      </body>
    </html>
  );
}
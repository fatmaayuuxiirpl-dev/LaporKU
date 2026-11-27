import type { Metadata } from "next";
import Link from "next/link";
import "./globals.css";

export const metadata: Metadata = {
  title: "LaporKu — Pelaporan & Pemantauan Fasilitas Sekolah",
  description:
    "Platform pelaporan kerusakan fasilitas sekolah yang transparan, cepat, dan mudah dilacak.",
};

const navItems = [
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
    <html lang="id">
      <body className="flex min-h-screen flex-col text-[#2a1822] antialiased">
        <header className="sticky top-0 z-30 border-b border-pink-200/80 bg-white/85 backdrop-blur-md">
          <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-4 py-3.5 sm:px-6">
            <Link href="/" className="group flex items-center gap-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-br from-pink-500 to-rose-600 text-sm font-extrabold tracking-wide text-white shadow-md shadow-pink-200 transition group-hover:scale-105">
                LK
              </span>
              <div>
                <span className="block text-base font-extrabold tracking-tight text-pink-950">
                  LaporKu
                </span>
                <span className="block text-[11px] font-medium text-rose-700/75">
                  Fasilitas &amp; Sarpras Sekolah
                </span>
              </div>
            </Link>

            <nav
              aria-label="Navigasi utama"
              className="flex flex-wrap items-center gap-1.5 sm:gap-2"
            >
              {navItems.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  className="rounded-xl px-3.5 py-2 text-sm font-semibold text-rose-950/90 transition hover:bg-pink-100/80 hover:text-pink-700"
                >
                  {item.label}
                </Link>
              ))}

              <Link
                href="/lapor"
                className="ml-1 rounded-xl bg-gradient-to-r from-pink-600 to-rose-600 px-4 py-2 text-sm font-semibold text-white shadow-sm shadow-pink-200 transition hover:from-pink-700 hover:to-rose-700"
              >
                + Buat Laporan
              </Link>

              <Link
                href="/admin"
                className="rounded-xl border border-pink-200 bg-pink-50/90 px-3.5 py-2 text-sm font-semibold text-pink-900 transition hover:border-pink-300 hover:bg-pink-100"
              >
                Panel Admin
              </Link>
            </nav>
          </div>
        </header>

        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6 sm:py-10">
          {children}
        </main>

        <footer className="border-t border-pink-200/80 bg-white/90">
          <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-2 px-4 py-5 text-xs text-rose-900/70 sm:flex-row sm:px-6">
            <p className="font-medium">
              LaporKu — Sistem Pelaporan Kerusakan Fasilitas Sekolah
            </p>
            <p>Terstruktur • Transparan • Terpantau Real-Time</p>
          </div>
        </footer>
      </body>
    </html>
  );
}
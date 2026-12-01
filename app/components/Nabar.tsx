"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const navItems = [
  { href: "/", label: "Beranda" },
  { href: "/laporan", label: "Daftar Laporan" },
  { href: "/lacak", label: "Lacak Kode" },
];

export default function Navbar() {
  const pathname = usePathname();

  return (
    <header className="sticky top-0 z-40 border-b border-pink-200 bg-white/95 shadow-2xs backdrop-blur-xs">
      {/* Strip Identitas Layanan Resmi */}
      <div className="border-b border-pink-200/80 bg-gradient-to-r from-pink-100 via-pink-50 to-rose-100">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-1 text-[11px] font-semibold text-rose-950/80 sm:px-6">
          <span>Portal Layanan Sarana &amp; Prasarana Sekolah</span>
          <span className="hidden sm:inline text-pink-700">
            Layanan Aktif • Senin–Jumat (07.00–15.00 WIB)
          </span>
        </div>
      </div>

      {/* Bar Navigasi Utama */}
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
        {/* Identitas Brand / Sistem */}
        <Link href="/" className="flex shrink-0 items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-pink-300 bg-gradient-to-br from-pink-500 to-rose-600 text-sm font-bold tracking-wide text-white shadow-2xs">
            LK
          </span>
          <div className="leading-tight">
            <div className="flex items-center gap-2">
              <span className="text-base font-bold tracking-tight text-rose-950">
                LaporKu
              </span>
              <span className="hidden rounded-md border border-pink-200 bg-pink-50 px-1.5 py-0.5 text-[10px] font-bold uppercase text-pink-700 sm:inline">
                Resmi
              </span>
            </div>
            <p className="text-[11px] font-medium text-rose-900/70">
              Sistem Informasi Fasilitas Sekolah
            </p>
          </div>
        </Link>

        {/* Menu Navigasi Tengah */}
        <nav
          aria-label="Navigasi Utama"
          className="hidden items-center gap-1 md:flex"
        >
          {navItems.map((item) => {
            const aktif =
              item.href === "/"
                ? pathname === "/"
                : pathname.startsWith(item.href);

            return (
              <Link
                key={item.href}
                href={item.href}
                className={`rounded-xl px-3.5 py-2 text-sm font-semibold transition ${
                  aktif
                    ? "border border-pink-200 bg-pink-100/90 text-pink-800"
                    : "border border-transparent text-rose-950/75 hover:bg-pink-50 hover:text-pink-700"
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        {/* Aksi Utama & Portal Petugas */}
        <div className="flex shrink-0 items-center gap-2">
          <Link
            href="/lapor"
            className="inline-flex items-center justify-center rounded-xl bg-pink-600 px-3.5 py-2 text-xs font-bold text-white shadow-2xs transition hover:bg-pink-700 sm:px-4 sm:text-sm"
          >
            + Buat Laporan
          </Link>
          <Link
            href="/admin"
            className="inline-flex items-center justify-center rounded-xl border border-pink-300 bg-pink-50 px-3.5 py-2 text-xs font-bold text-rose-950 transition hover:bg-pink-100 sm:px-4 sm:text-sm"
          >
            Panel Admin
          </Link>
        </div>
      </div>

      {/* Menu Navigasi Mobile */}
      <nav
        aria-label="Navigasi Mobile"
        className="flex items-center justify-center gap-1.5 border-t border-pink-100 bg-pink-50/60 px-4 py-2 md:hidden"
      >
        {navItems.map((item) => {
          const aktif =
            item.href === "/"
              ? pathname === "/"
              : pathname.startsWith(item.href);

          return (
            <Link
              key={item.href}
              href={item.href}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                aktif
                  ? "bg-pink-600 text-white"
                  : "text-rose-950/75 hover:bg-pink-100"
              }`}
            >
              {item.label}
            </Link>
          );
        })}
      </nav>
    </header>
  );
}
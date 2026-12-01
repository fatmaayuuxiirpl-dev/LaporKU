"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { supabasePublic } from "@/lib/supabase";

type KategoriRow = {
  id: string | number;
  nama: string;
};

function IlustrasiHeroSekolah() {
  return (
    <div className="mt-5 flex items-center gap-4 rounded-2xl border border-pink-300 bg-pink-50/95 p-4 shadow-2xs">
      <div className="flex h-20 w-24 shrink-0 items-center justify-center rounded-xl border border-pink-300 bg-gradient-to-br from-pink-100 to-rose-200/80">
        <svg
          viewBox="0 0 120 96"
          className="h-14 w-20"
          fill="none"
          aria-hidden="true"
        >
          <path
            d="M22 42L60 16l38 26"
            stroke="#db2777"
            strokeWidth="5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <rect
            x="30"
            y="42"
            width="60"
            height="38"
            rx="6"
            fill="#fbcfe8"
            stroke="#ec4899"
            strokeWidth="3"
          />
          <rect x="52" y="56" width="16" height="24" rx="3" fill="#db2777" />
          <rect x="37" y="50" width="9" height="9" rx="2" fill="#f472b6" />
          <rect x="74" y="50" width="9" height="9" rx="2" fill="#f472b6" />
          <circle cx="92" cy="26" r="11" fill="#ec4899" />
          <path
            d="M87.5 26l3 3 6-6"
            stroke="#ffffff"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </div>

      <div className="min-w-0 flex-1">
        <p className="text-[11px] font-bold uppercase tracking-wider text-pink-700">
          Pemantauan Sarana Terpadu
        </p>
        <p className="mt-0.5 text-sm font-bold text-rose-950">
          Pendataan Fasilitas Ruang Kelas, Lab &amp; Lingkungan Sekolah
        </p>
        <p className="mt-0.5 text-xs text-rose-900/75">
          Terhubung langsung dengan data kategori dan laporan fasilitas aktif.
        </p>
      </div>
    </div>
  );
}

export default function BerandaUtamaPage() {
  const [kategoriList, setKategoriList] = useState<KategoriRow[]>([]);
  const [totalLaporan, setTotalLaporan] = useState<number | null>(null);

  useEffect(() => {
    let active = true;

    async function loadRingkasan() {
      try {
        const [{ data: katData }, { data: lapData }] = await Promise.all([
          supabasePublic.from("kategori").select("*"),
          supabasePublic.from("laporan").select("id"),
        ]);

        if (!active) return;

        if (Array.isArray(katData)) {
          setKategoriList(katData as KategoriRow[]);
        }
        if (Array.isArray(lapData)) {
          setTotalLaporan(lapData.length);
        }
      } catch {
        // Tetap tampilkan antarmuka utama dengan aman jika koneksi tertunda
      }
    }

    void loadRingkasan();
    return () => {
      active = false;
    };
  }, []);

  return (
    <div className="min-h-screen bg-gradient-to-b from-pink-100/80 via-pink-50/70 to-pink-50/30 text-rose-950">
      <div className="mx-auto max-w-6xl space-y-10 px-4 py-8 sm:px-6 sm:py-10">
        {/* Hero Section dengan Gradasi Pink Pastel & Ilustrasi */}
        <section className="relative overflow-hidden rounded-3xl border border-pink-300 bg-gradient-to-r from-pink-200 via-pink-100 to-rose-200 p-6 shadow-sm sm:p-8">
          {/* Gradasi & Ilustrasi Pink Pastel di Latar */}
          <svg
            viewBox="0 0 640 320"
            className="pointer-events-none absolute inset-y-0 right-0 h-full w-auto opacity-55"
            fill="none"
            aria-hidden="true"
          >
            <defs>
              <linearGradient id="pinkGradA" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#f472b6" />
                <stop offset="100%" stopColor="#fbcfe8" />
              </linearGradient>
              <linearGradient id="pinkGradB" x1="0" y1="1" x2="1" y2="0">
                <stop offset="0%" stopColor="#ec4899" />
                <stop offset="100%" stopColor="#f9a8d4" />
              </linearGradient>
            </defs>
            <circle cx="510" cy="70" r="135" fill="url(#pinkGradA)" />
            <circle cx="410" cy="235" r="110" fill="url(#pinkGradB)" opacity="0.55" />
            <rect
              x="445"
              y="105"
              width="150"
              height="95"
              rx="22"
              fill="#fdf2f8"
              fillOpacity="0.8"
              stroke="#ec4899"
              strokeWidth="2.5"
            />
          </svg>

          <div className="relative z-10 grid grid-cols-1 items-center gap-6 lg:grid-cols-12 lg:gap-8">
            <div className="space-y-3.5 lg:col-span-7">
              <div className="inline-flex items-center gap-2 rounded-full border border-pink-300 bg-pink-50 px-3.5 py-1 text-xs font-bold text-pink-700">
                <span className="h-2 w-2 rounded-full bg-pink-600" />
                Layanan Aktif • Sarana &amp; Prasarana Sekolah
              </div>

              <h1 className="text-3xl font-bold leading-tight tracking-tight text-rose-950 sm:text-4xl">
                Kelola &amp; Pantau Kondisi Fasilitas Sekolah Lebih Terarah
              </h1>

              <p className="max-w-2xl text-sm leading-relaxed text-rose-950/80 sm:text-base">
                LaporKu memudahkan warga sekolah melaporkan kendala sarana
                prasarana, melacak progres perbaikan menggunakan kode laporan,
                serta meninjau arsip penanganan secara transparan dalam satu
                portal terpadu.
              </p>

              <IlustrasiHeroSekolah />
            </div>

            {/* Kartu Ringkasan Layanan di Sisi Kanan Hero */}
            <div className="rounded-2xl border border-pink-300 bg-gradient-to-br from-pink-100 via-pink-50 to-rose-100 p-5 sm:p-6 lg:col-span-5">
              <div className="rounded-2xl border border-pink-200 bg-white/95 p-5 shadow-2xs">
                <div className="flex items-center justify-between border-b border-pink-100 pb-3.5">
                  <div>
                    <p className="text-[11px] font-bold uppercase tracking-wider text-pink-600">
                      Pusat Layanan Terpadu
                    </p>
                    <p className="mt-0.5 text-base font-bold text-rose-950">
                      LaporKu Sarpras
                    </p>
                  </div>
                  <span className="rounded-lg border border-pink-200 bg-pink-100/80 px-2.5 py-1 text-xs font-bold text-pink-700">
                    Resmi
                  </span>
                </div>

                <div className="mt-4 grid grid-cols-2 gap-3">
                  <div className="rounded-xl border border-pink-200 bg-pink-50 p-3.5">
                    <p className="text-[11px] font-semibold text-pink-900/75">
                      Laporan Tercatat
                    </p>
                    <p className="mt-1 text-xl font-bold text-rose-950 tabular-nums">
                      {totalLaporan !== null ? totalLaporan : "Tersedia"}
                    </p>
                  </div>
                  <div className="rounded-xl border border-pink-200 bg-pink-50 p-3.5">
                    <p className="text-[11px] font-semibold text-pink-900/75">
                      Kategori Aktif
                    </p>
                    <p className="mt-1 text-xl font-bold text-rose-950 tabular-nums">
                      {kategoriList.length > 0 ? kategoriList.length : "5+"}
                    </p>
                  </div>
                </div>

                <div className="mt-4 space-y-2 border-t border-pink-100 pt-3.5 text-xs text-rose-950/75">
                  <div className="flex items-center justify-between">
                    <span className="font-medium text-rose-900/70">
                      Jam Pelayanan
                    </span>
                    <span className="font-bold text-rose-950">
                      Senin – Jumat, 07.00 – 15.00 WIB
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="font-medium text-rose-900/70">
                      Unit Penanggung Jawab
                    </span>
                    <span className="font-bold text-rose-950">
                      Bidang Sarana &amp; Prasarana
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Fitur & Layanan Utama */}
        <section className="space-y-4">
          <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-end">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-pink-600">
                Layanan Utama
              </p>
              <h2 className="text-xl font-bold text-rose-950 sm:text-2xl">
                Akses Cepat Kebutuhan Pelaporan
              </h2>
            </div>
            <Link
              href="/admin"
              className="text-xs font-bold text-pink-700 hover:underline sm:text-sm"
            >
              Portal Petugas &amp; Admin →
            </Link>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            <Link
              href="/lapor"
              className="group rounded-2xl border border-pink-200 bg-white/95 p-5 shadow-xs transition hover:-translate-y-0.5 hover:border-pink-400 hover:bg-pink-50/40 hover:shadow-sm"
            >
              <p className="text-xs font-bold uppercase tracking-wider text-pink-600">
                01 • Pelaporan
              </p>
              <h3 className="mt-1.5 text-base font-bold text-rose-950 group-hover:text-pink-700">
                Sampaikan Kerusakan Fasilitas
              </h3>
              <p className="mt-1.5 text-xs leading-relaxed text-rose-950/70 sm:text-sm">
                Laporkan kendala AC, proyektor, sanitasi, meja kursi, atau
                penerangan lengkap dengan lokasi dan keterangan kondisi.
              </p>
            </Link>

            <Link
              href="/lacak"
              className="group rounded-2xl border border-pink-200 bg-white/95 p-5 shadow-xs transition hover:-translate-y-0.5 hover:border-pink-400 hover:bg-pink-50/40 hover:shadow-sm"
            >
              <p className="text-xs font-bold uppercase tracking-wider text-pink-600">
                02 • Penelusuran
              </p>
              <h3 className="mt-1.5 text-base font-bold text-rose-950 group-hover:text-pink-700">
                Cek Status dengan Kode Laporan
              </h3>
              <p className="mt-1.5 text-xs leading-relaxed text-rose-950/70 sm:text-sm">
                Pantau apakah laporan masih baru, sedang diproses oleh petugas,
                atau sudah selesai ditindaklanjuti.
              </p>
            </Link>

            <Link
              href="/laporan"
              className="group rounded-2xl border border-pink-200 bg-white/95 p-5 shadow-xs transition hover:-translate-y-0.5 hover:border-pink-400 hover:bg-pink-50/40 hover:shadow-sm"
            >
              <p className="text-xs font-bold uppercase tracking-wider text-pink-600">
                03 • Transparansi
              </p>
              <h3 className="mt-1.5 text-base font-bold text-rose-950 group-hover:text-pink-700">
                Telusuri Arsip &amp; Dukungan
              </h3>
              <p className="mt-1.5 text-xs leading-relaxed text-rose-950/70 sm:text-sm">
                Lihat daftar laporan fasilitas sekolah, saring berdasarkan
                kategori atau status, dan berikan dukungan pada prioritas ruang.
              </p>
            </Link>
          </div>
        </section>

        {/* Kategori Fasilitas & Alur Kerja */}
        <section className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="rounded-2xl border border-pink-200 bg-white/95 p-6 shadow-xs lg:col-span-7">
            <p className="text-xs font-bold uppercase tracking-wider text-pink-600">
              Alur Penanganan
            </p>
            <h2 className="mt-1 text-lg font-bold text-rose-950">
              Bagaimana Laporan Anda Diproses?
            </h2>

            <div className="mt-4 space-y-4 text-xs sm:text-sm">
              <div className="flex gap-3.5">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-pink-600 text-xs font-bold text-white">
                  1
                </span>
                <div>
                  <p className="font-bold text-rose-950">
                    Pengajuan &amp; Pencatatan Data
                  </p>
                  <p className="mt-0.5 text-rose-950/70">
                    Laporan tersimpan ke sistem dan mendapatkan kode unik untuk
                    memudahkan pelacakan.
                  </p>
                </div>
              </div>

              <div className="flex gap-3.5">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-pink-200 text-xs font-bold text-pink-900 ring-1 ring-pink-300">
                  2
                </span>
                <div>
                  <p className="font-bold text-rose-950">
                    Pemeriksaan &amp; Penjadwalan Petugas
                  </p>
                  <p className="mt-0.5 text-rose-950/70">
                    Tim sarana prasarana meninjau kebutuhan perbaikan sesuai
                    kategori dan tingkat urgensi fasilitas.
                  </p>
                </div>
              </div>

              <div className="flex gap-3.5">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-pink-200 text-xs font-bold text-pink-900 ring-1 ring-pink-300">
                  3
                </span>
                <div>
                  <p className="font-bold text-rose-950">
                    Penyelesaian &amp; Pembaruan Status
                  </p>
                  <p className="mt-0.5 text-rose-950/70">
                    Status laporan diperbarui menjadi selesai setelah fasilitas
                    kembali berfungsi dengan baik.
                  </p>
                </div>
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-pink-200 bg-white/95 p-6 shadow-xs lg:col-span-5">
            <p className="text-xs font-bold uppercase tracking-wider text-pink-600">
              Ruang Lingkup
            </p>
            <h2 className="mt-1 text-lg font-bold text-rose-950">
              Kategori Fasilitas Sekolah
            </h2>
            <p className="mt-1.5 text-xs text-rose-950/70">
              Bidang fasilitas yang dapat dilaporkan melalui layanan LaporKu:
            </p>

            <div className="mt-4 flex flex-wrap gap-2">
              {(kategoriList.length > 0
                ? kategoriList.map((k) => k.nama)
                : [
                    "Pendingin Ruangan",
                    "Proyektor & Audio",
                    "Sanitasi & Air",
                    "Meja & Kursi",
                    "Penerangan & Listrik",
                  ]
              ).map((namaKat) => (
                <span
                  key={namaKat}
                  className="rounded-xl border border-pink-200 bg-pink-100/70 px-3 py-1.5 text-xs font-semibold text-pink-950"
                >
                  {namaKat}
                </span>
              ))}
            </div>

            <div className="mt-6 rounded-xl border border-pink-200 bg-pink-50 p-4 text-xs leading-relaxed text-rose-950/75">
              <p className="font-bold text-rose-950">Tips Pelaporan Cepat</p>
              <p className="mt-1">
                Sertakan nama ruang atau lantai secara jelas agar tim teknis
                dapat langsung menuju titik lokasi kerusakan.
              </p>
            </div>
          </div>
        </section>

        {/* Footer Website */}
        <footer className="flex flex-col items-start justify-between gap-3 border-t border-pink-200 pt-6 text-xs text-rose-950/70 sm:flex-row sm:items-center">
          <div>
            <span className="font-bold text-rose-950">LaporKu</span> • Sistem
            Informasi Sarana &amp; Prasarana Sekolah
          </div>
          <div className="flex flex-wrap items-center gap-4">
            <Link href="/lapor" className="hover:text-pink-700 hover:underline">
              Buat Laporan
            </Link>
            <Link href="/laporan" className="hover:text-pink-700 hover:underline">
              Daftar Laporan
            </Link>
            <Link href="/lacak" className="hover:text-pink-700 hover:underline">
              Lacak Kode
            </Link>
            <Link href="/admin" className="hover:text-pink-700 hover:underline">
              Panel Admin
            </Link>
          </div>
        </footer>
      </div>
    </div>
  );
}
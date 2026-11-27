"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { supabasePublic } from "@/lib/supabase";

type KategoriInfo = {
  id: string;
  nama: string;
  slug: string;
};

type LaporanDetail = {
  id: string;
  kode_laporan: string;
  judul: string;
  deskripsi: string;
  lokasi: string;
  status: "baru" | "diproses" | "selesai" | string;
  jumlah_dukungan: number | null;
  nama_pelapor?: string | null;
  kontak_pelapor?: string | null;
  catatan_admin?: string | null;
  tanggapan?: string | null;
  created_at: string;
  updated_at?: string | null;
  kategori?: KategoriInfo | KategoriInfo[] | null;
};

function getKategoriNama(kategori: LaporanDetail["kategori"]): string {
  if (!kategori) return "Fasilitas Sekolah";
  if (Array.isArray(kategori)) {
    return kategori[0]?.nama ?? "Fasilitas Sekolah";
  }
  return kategori.nama ?? "Fasilitas Sekolah";
}

function getStatusStyle(status: string) {
  switch (status) {
    case "diproses":
      return {
        label: "Diproses",
        badgeClass: "border-amber-200 bg-amber-50 text-amber-800",
        stepIndex: 1,
      };
    case "selesai":
      return {
        label: "Selesai",
        badgeClass: "border-emerald-200 bg-emerald-50 text-emerald-800",
        stepIndex: 2,
      };
    default:
      return {
        label: "Baru",
        badgeClass: "border-pink-200 bg-pink-50 text-pink-800",
        stepIndex: 0,
      };
  }
}

function formatTanggalLengkap(isoDate?: string | null) {
  if (!isoDate) return "-";
  try {
    return new Intl.DateTimeFormat("id-ID", {
      day: "2-digit",
      month: "long",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    }).format(new Date(isoDate));
  } catch {
    return isoDate;
  }
}

export default function DetailLaporanPage() {
  const params = useParams<{ kode: string }>();
  const rawKode = params?.kode ? decodeURIComponent(params.kode) : "";

  const [laporan, setLaporan] = useState<LaporanDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [supporting, setSupporting] = useState(false);
  const [hasSupported, setHasSupported] = useState(false);
  const [supportFeedback, setSupportFeedback] = useState<string | null>(null);

  const fetchDetail = useCallback(async () => {
    if (!rawKode) {
      setNotFound(true);
      setLoading(false);
      return;
    }

    setLoading(true);
    setErrorMsg(null);
    setNotFound(false);

    try {
      const { data, error } = await supabasePublic
        .from("laporan")
        .select("*")
        .ilike("kode_laporan", rawKode.trim())
        .maybeSingle();

      if (error) {
        setErrorMsg(error.message || "Gagal memuat detail laporan.");
        setLoading(false);
        return;
      }

      if (!data) {
        setNotFound(true);
        setLoading(false);
        return;
      }

      let kategoriData: KategoriInfo | null = null;
      if (data.kategori_id) {
        const { data: kat } = await supabasePublic
          .from("kategori")
          .select("id, nama, slug")
          .eq("id", data.kategori_id)
          .maybeSingle();
        if (kat) kategoriData = kat as KategoriInfo;
      }

      const detailRow: LaporanDetail = {
        ...(data as LaporanDetail),
        kategori: kategoriData,
      };

      setLaporan(detailRow);

      try {
        const key = `laporku_supported_${detailRow.kode_laporan.toUpperCase()}`;
        if (window.localStorage.getItem(key) === "1") {
          setHasSupported(true);
        }
      } catch {
        // Abaikan jika localStorage tidak tersedia
      }
    } catch {
      setErrorMsg("Terjadi kesalahan saat mengambil data laporan.");
    } finally {
      setLoading(false);
    }
  }, [rawKode]);

  useEffect(() => {
    fetchDetail();
  }, [fetchDetail]);

  async function handleDukung() {
    if (!laporan || supporting || hasSupported) return;

    setSupporting(true);
    setSupportFeedback(null);

    const currentCount = laporan.jumlah_dukungan ?? 0;
    const nextCount = currentCount + 1;

    try {
      const { data, error } = await supabasePublic
        .from("laporan")
        .update({ jumlah_dukungan: nextCount })
        .eq("id", laporan.id)
        .select("jumlah_dukungan")
        .single();

      if (error) {
        setSupportFeedback(
          error.message || "Gagal menambahkan dukungan saat ini."
        );
        setSupporting(false);
        return;
      }

      const updatedCount =
        typeof data?.jumlah_dukungan === "number"
          ? data.jumlah_dukungan
          : nextCount;

      setLaporan((prev) =>
        prev ? { ...prev, jumlah_dukungan: updatedCount } : prev
      );
      setHasSupported(true);
      setSupportFeedback("Terima kasih! Dukungan kamu sudah tercatat.");

      try {
        const key = `laporku_supported_${laporan.kode_laporan.toUpperCase()}`;
        window.localStorage.setItem(key, "1");
      } catch {
        // Abaikan jika localStorage tidak tersedia
      }
    } catch {
      setSupportFeedback("Terjadi kesalahan jaringan saat mengirim dukungan.");
    } finally {
      setSupporting(false);
    }
  }

  if (loading) {
    return (
      <div className="mx-auto max-w-4xl space-y-6">
        <div className="h-48 animate-pulse rounded-3xl border border-pink-200/80 bg-white/90 p-8" />
        <div className="h-64 animate-pulse rounded-3xl border border-pink-200/80 bg-white/90 p-8" />
      </div>
    );
  }

  if (errorMsg) {
    return (
      <div className="mx-auto max-w-3xl rounded-3xl border border-rose-300 bg-rose-50/90 p-8 text-center">
        <h1 className="text-xl font-extrabold text-rose-950">
          Gagal Memuat Laporan
        </h1>
        <p className="mt-2 text-sm text-rose-900/80">{errorMsg}</p>
        <div className="mt-5 flex justify-center gap-3">
          <button
            type="button"
            onClick={fetchDetail}
            className="rounded-xl bg-pink-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-pink-700"
          >
            Coba Lagi
          </button>
          <Link
            href="/laporan"
            className="rounded-xl border border-pink-200 bg-white px-4 py-2.5 text-sm font-semibold text-pink-950 hover:bg-pink-50"
          >
            Kembali ke Daftar
          </Link>
        </div>
      </div>
    );
  }

  if (notFound || !laporan) {
    return (
      <div className="mx-auto max-w-3xl rounded-3xl border border-pink-200 bg-white/95 p-8 text-center shadow-2xs sm:p-10">
        <span className="inline-block rounded-full bg-pink-100 px-3.5 py-1 text-xs font-bold text-pink-800">
          Kode Tidak Ditemukan
        </span>
        <h1 className="mt-3 text-2xl font-extrabold text-pink-950">
          Laporan &ldquo;{rawKode}&rdquo; Tidak Ditemukan
        </h1>
        <p className="mt-2 text-sm text-rose-950/75">
          Periksa kembali penulisan kode laporan atau cari lewat halaman lacak
          kode.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Link
            href="/lacak"
            className="rounded-2xl bg-gradient-to-r from-pink-600 to-rose-600 px-5 py-3 text-sm font-semibold text-white hover:from-pink-700 hover:to-rose-700"
          >
            Lacak Kode Laporan
          </Link>
          <Link
            href="/laporan"
            className="rounded-2xl border border-pink-200 bg-white px-5 py-3 text-sm font-semibold text-pink-950 hover:bg-pink-50"
          >
            Lihat Semua Laporan
          </Link>
        </div>
      </div>
    );
  }

  const statusInfo = getStatusStyle(laporan.status);
  const catatanPenanganan = laporan.tanggapan || laporan.catatan_admin;
  const steps = [
    { label: "Baru", desc: "Laporan diterima sistem" },
    { label: "Diproses", desc: "Sedang ditangani sarpras" },
    { label: "Selesai", desc: "Perbaikan selesai" },
  ];

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      {/* Navigasi Kembali */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/laporan"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-pink-800 transition hover:text-pink-950 hover:underline"
        >
          ← Kembali ke Daftar Laporan
        </Link>

        <span className="rounded-xl border border-pink-200 bg-white px-3 py-1.5 font-mono text-xs font-bold text-pink-900">
          {laporan.kode_laporan}
        </span>
      </div>

      {/* Kartu Utama Detail Laporan */}
      <article className="space-y-6 rounded-3xl border border-pink-200/90 bg-white/95 p-6 shadow-sm sm:p-8">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-pink-100 pb-5">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-lg bg-pink-50 px-2.5 py-1 font-mono text-xs font-bold text-pink-800">
                {laporan.kode_laporan}
              </span>
              <span className="rounded-full border border-pink-200/80 bg-rose-50/70 px-3 py-0.5 text-xs font-semibold text-rose-900">
                {getKategoriNama(laporan.kategori)}
              </span>
            </div>
            <h1 className="text-2xl font-extrabold tracking-tight text-pink-950 sm:text-3xl">
              {laporan.judul}
            </h1>
          </div>

          <span
            className={`rounded-full border px-4 py-1.5 text-xs font-bold ${statusInfo.badgeClass}`}
          >
            Status: {statusInfo.label}
          </span>
        </div>

        {/* Alur Progres Status */}
        <div className="grid grid-cols-1 gap-3 rounded-2xl border border-pink-100 bg-[#fff9fb] p-4 sm:grid-cols-3">
          {steps.map((step, idx) => {
            const active = idx <= statusInfo.stepIndex;
            return (
              <div
                key={step.label}
                className={`rounded-xl border p-3 transition ${
                  active
                    ? "border-pink-300 bg-white shadow-2xs"
                    : "border-pink-100 bg-pink-50/40 opacity-65"
                }`}
              >
                <div className="flex items-center gap-2">
                  <span
                    className={`flex h-6 w-6 items-center justify-center rounded-full text-xs font-bold ${
                      active
                        ? "bg-gradient-to-r from-pink-600 to-rose-600 text-white"
                        : "bg-pink-200/70 text-rose-900"
                    }`}
                  >
                    {idx + 1}
                  </span>
                  <span className="text-sm font-bold text-pink-950">
                    {step.label}
                  </span>
                </div>
                <p className="mt-1.5 text-xs text-rose-900/70">{step.desc}</p>
              </div>
            );
          })}
        </div>

        {/* Deskripsi Lengkap */}
        <div className="space-y-2">
          <h2 className="text-xs font-bold uppercase tracking-wider text-rose-900/65">
            Deskripsi Kerusakan
          </h2>
          <p className="whitespace-pre-line rounded-2xl border border-pink-100 bg-[#fffafd] p-4 text-sm leading-relaxed text-pink-950/90 sm:text-base">
            {laporan.deskripsi}
          </p>
        </div>

        {/* Metadata */}
        <div className="grid grid-cols-1 gap-4 rounded-2xl border border-pink-100 bg-pink-50/40 p-4 text-xs sm:grid-cols-2 lg:grid-cols-3 sm:text-sm">
          <div>
            <span className="block text-xs font-semibold text-rose-900/65">
              Lokasi Kerusakan
            </span>
            <span className="mt-0.5 block font-bold text-pink-950">
              {laporan.lokasi}
            </span>
          </div>

          <div>
            <span className="block text-xs font-semibold text-rose-900/65">
              Tanggal Dilaporkan
            </span>
            <span className="mt-0.5 block font-semibold text-pink-950">
              {formatTanggalLengkap(laporan.created_at)}
            </span>
          </div>

          <div>
            <span className="block text-xs font-semibold text-rose-900/65">
              Pelapor
            </span>
            <span className="mt-0.5 block font-semibold text-pink-950">
              {laporan.nama_pelapor
                ? `${laporan.nama_pelapor}${
                    laporan.kontak_pelapor ? ` (${laporan.kontak_pelapor})` : ""
                  }`
                : "Warga Sekolah (Anonim)"}
            </span>
          </div>
        </div>

        {/* Catatan / Tanggapan Penanganan */}
        {catatanPenanganan && (
          <div className="rounded-2xl border border-pink-200 bg-gradient-to-r from-pink-50/90 to-rose-50/80 p-5">
            <h2 className="text-xs font-bold uppercase tracking-wider text-pink-900">
              Catatan Penanganan Petugas / Admin
            </h2>
            <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-pink-950">
              {catatanPenanganan}
            </p>
          </div>
        )}

        {/* Aksi Dukungan */}
        <div className="flex flex-col justify-between gap-4 border-t border-pink-100 pt-6 sm:flex-row sm:items-center">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-rose-900/65">
              Dukungan Warga Sekolah
            </p>
            <p className="mt-1 text-2xl font-extrabold text-pink-950">
              ♥ {laporan.jumlah_dukungan ?? 0}{" "}
              <span className="text-sm font-semibold text-rose-900/75">
                dukungan tercatat
              </span>
            </p>
            {supportFeedback && (
              <p className="mt-1 text-xs font-semibold text-pink-700">
                {supportFeedback}
              </p>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={handleDukung}
              disabled={supporting || hasSupported}
              className={`rounded-2xl px-6 py-3 text-sm font-semibold transition ${
                hasSupported
                  ? "border border-pink-200 bg-pink-100 text-pink-900 cursor-default"
                  : "bg-gradient-to-r from-pink-600 to-rose-600 text-white shadow-md shadow-pink-200/80 hover:from-pink-700 hover:to-rose-700 disabled:opacity-60"
              }`}
            >
              {supporting
                ? "Mengirim Dukungan..."
                : hasSupported
                ? "♥ Sudah Didukung"
                : "♥ Dukung Laporan Ini"}
            </button>

            <Link
              href="/lapor"
              className="rounded-2xl border border-pink-200 bg-white px-4 py-3 text-sm font-semibold text-pink-950 transition hover:bg-pink-50"
            >
              + Buat Laporan Baru
            </Link>
          </div>
        </div>
      </article>
    </div>
  );
}
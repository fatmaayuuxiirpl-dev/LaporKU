"use client";

import { Suspense, useCallback, useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { supabasePublic } from "@/lib/supabase";

type KategoriInfo = {
  id: string;
  nama: string;
  slug: string;
};

type LaporanTrack = {
  id: string;
  kode_laporan: string;
  judul: string;
  deskripsi: string;
  lokasi: string;
  status: "baru" | "diproses" | "selesai" | string;
  jumlah_dukungan: number | null;
  tanggapan?: string | null;
  catatan_admin?: string | null;
  created_at: string;
  kategori?: KategoriInfo | KategoriInfo[] | null;
};

function getKategoriNama(kategori: LaporanTrack["kategori"]): string {
  if (!kategori) return "Fasilitas Sekolah";
  if (Array.isArray(kategori)) {
    return kategori[0]?.nama ?? "Fasilitas Sekolah";
  }
  return kategori.nama ?? "Fasilitas Sekolah";
}

function getStatusBadge(status: string) {
  switch (status) {
    case "diproses":
      return {
        label: "Diproses",
        desc: "Laporan sedang ditindaklanjuti oleh bagian sarpras/petugas.",
        className: "border-amber-200 bg-amber-50 text-amber-800",
      };
    case "selesai":
      return {
        label: "Selesai",
        desc: "Kerusakan fasilitas telah selesai diperbaiki.",
        className: "border-emerald-200 bg-emerald-50 text-emerald-800",
      };
    default:
      return {
        label: "Baru",
        desc: "Laporan telah masuk dan menunggu peninjauan.",
        className: "border-pink-200 bg-pink-50 text-pink-800",
      };
  }
}

function formatTanggal(isoDate: string) {
  try {
    return new Intl.DateTimeFormat("id-ID", {
      day: "2-digit",
      month: "long",
      year: "numeric",
    }).format(new Date(isoDate));
  } catch {
    return isoDate;
  }
}

function LacakContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialKode = searchParams.get("kode") ?? "";

  const [kodeInput, setKodeInput] = useState(initialKode);
  const [searchedKode, setSearchedKode] = useState(initialKode.trim());
  const [hasil, setHasil] = useState<LaporanTrack | null>(null);
  const [loading, setLoading] = useState(false);
  const [notFound, setNotFound] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const cariLaporan = useCallback(async (targetKode: string) => {
    const cleanKode = targetKode.trim();
    setSearchedKode(cleanKode);
    setErrorMsg(null);
    setNotFound(false);
    setHasil(null);

    if (!cleanKode) {
      setLoading(false);
      return;
    }

    setLoading(true);
    try {
      const { data, error } = await supabasePublic
        .from("laporan")
        .select("*")
        .ilike("kode_laporan", cleanKode)
        .maybeSingle();

      if (error) {
        setErrorMsg(error.message || "Gagal melacak kode laporan.");
        setLoading(false);
        return;
      }

      if (!data) {
        setNotFound(true);
        setLoading(false);
        return;
      }

      let kategoriInfo: KategoriInfo | null = null;
      if (data.kategori_id) {
        const { data: kat } = await supabasePublic
          .from("kategori")
          .select("id, nama, slug")
          .eq("id", data.kategori_id)
          .maybeSingle();
        if (kat) kategoriInfo = kat as KategoriInfo;
      }

      setHasil({
        ...(data as LaporanTrack),
        kategori: kategoriInfo,
      });
    } catch {
      setErrorMsg("Terjadi kesalahan jaringan saat mencari laporan.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const fromUrl = (searchParams.get("kode") ?? "").trim();
    setKodeInput(searchParams.get("kode") ?? "");
    if (fromUrl) {
      cariLaporan(fromUrl);
    } else {
      setSearchedKode("");
      setHasil(null);
      setNotFound(false);
      setErrorMsg(null);
    }
  }, [searchParams, cariLaporan]);

  function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const clean = kodeInput.trim().toUpperCase();
    if (!clean) {
      setErrorMsg("Masukkan kode laporan terlebih dahulu, misalnya LPR-261127-ABCD.");
      return;
    }
    setKodeInput(clean);
    router.push(`/lacak?kode=${encodeURIComponent(clean)}`);
  }

  const badge = hasil ? getStatusBadge(hasil.status) : null;
  const catatan = hasil ? hasil.tanggapan || hasil.catatan_admin : null;

  return (
    <div className="mx-auto max-w-3xl space-y-8">
      {/* Header & Form Pencarian */}
      <section className="rounded-3xl border border-pink-200/90 bg-gradient-to-br from-white via-pink-50/70 to-rose-100/60 p-6 shadow-2xs sm:p-8">
        <span className="inline-block rounded-full border border-pink-200 bg-white px-3.5 py-1 text-xs font-semibold text-pink-800">
          Pelacakan Status Aduan
        </span>
        <h1 className="mt-3 text-2xl font-extrabold tracking-tight text-pink-950 sm:text-3xl">
          Lacak Status Laporanmu
        </h1>
        <p className="mt-1.5 text-sm leading-relaxed text-rose-950/75">
          Masukkan kode unik laporan yang kamu terima setelah mengirim formulir
          untuk melihat progres penanganan terbaru.
        </p>

        <form onSubmit={handleSubmit} className="mt-6 flex flex-col gap-3 sm:flex-row">
          <input
            type="text"
            value={kodeInput}
            onChange={(e) => setKodeInput(e.target.value)}
            placeholder="Contoh: LPR-261127-A1B2"
            aria-label="Kode laporan"
            className="flex-1 rounded-2xl border border-pink-200 bg-white px-4 py-3 font-mono text-sm font-semibold uppercase text-pink-950 placeholder:normal-case placeholder:font-sans placeholder:text-rose-900/40 focus:border-pink-500 focus:outline-none focus:ring-4 focus:ring-pink-100"
          />
          <button
            type="submit"
            disabled={loading}
            className="rounded-2xl bg-gradient-to-r from-pink-600 to-rose-600 px-6 py-3 text-sm font-semibold text-white shadow-sm shadow-pink-200 transition hover:from-pink-700 hover:to-rose-700 disabled:opacity-60"
          >
            {loading ? "Mencari..." : "Lacak Laporan"}
          </button>
        </form>
      </section>

      {/* Pesan Error */}
      {errorMsg && (
        <div
          role="alert"
          className="rounded-2xl border border-rose-300 bg-rose-50 px-5 py-4 text-sm font-medium text-rose-900"
        >
          {errorMsg}
        </div>
      )}

      {/* Loading Skeleton */}
      {loading && (
        <div className="h-48 animate-pulse rounded-3xl border border-pink-200/80 bg-white/90 p-6" />
      )}

      {/* Tidak Ditemukan */}
      {!loading && notFound && searchedKode && (
        <section className="rounded-3xl border border-dashed border-pink-300 bg-white/95 p-8 text-center">
          <p className="text-base font-extrabold text-pink-950">
            Kode &ldquo;{searchedKode}&rdquo; Tidak Ditemukan
          </p>
          <p className="mt-1.5 text-sm text-rose-950/75">
            Pastikan kode yang diketik sudah sesuai atau jelajahi seluruh laporan
            di halaman daftar laporan.
          </p>
          <div className="mt-5 flex flex-wrap justify-center gap-3">
            <Link
              href="/laporan"
              className="rounded-2xl border border-pink-200 bg-pink-50 px-4 py-2.5 text-xs font-semibold text-pink-900 hover:bg-pink-100"
            >
              Lihat Daftar Laporan
            </Link>
            <Link
              href="/lapor"
              className="rounded-2xl bg-pink-600 px-4 py-2.5 text-xs font-semibold text-white hover:bg-pink-700"
            >
              + Buat Laporan Baru
            </Link>
          </div>
        </section>
      )}

      {/* Hasil Pelacakan */}
      {!loading && hasil && badge && (
        <section className="space-y-5 rounded-3xl border border-pink-200/90 bg-white/95 p-6 shadow-sm sm:p-8">
          <div className="flex flex-wrap items-start justify-between gap-3 border-b border-pink-100 pb-4">
            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-lg bg-pink-50 px-2.5 py-1 font-mono text-xs font-bold text-pink-800">
                  {hasil.kode_laporan}
                </span>
                <span className="text-xs font-medium text-rose-900/70">
                  {getKategoriNama(hasil.kategori)} • {hasil.lokasi}
                </span>
              </div>
              <h2 className="text-xl font-extrabold text-pink-950">
                {hasil.judul}
              </h2>
            </div>

            <span
              className={`rounded-full border px-3.5 py-1 text-xs font-bold ${badge.className}`}
            >
              {badge.label}
            </span>
          </div>

          <p className="rounded-2xl border border-pink-100 bg-[#fff9fb] px-4 py-3 text-xs font-medium text-rose-950/80 sm:text-sm">
            {badge.desc}
          </p>

          <p className="text-sm leading-relaxed text-pink-950/85">
            {hasil.deskripsi}
          </p>

          {catatan && (
            <div className="rounded-2xl border border-pink-200 bg-pink-50/70 p-4">
              <p className="text-xs font-bold uppercase tracking-wider text-pink-900">
                Catatan Penanganan
              </p>
              <p className="mt-1 text-sm text-pink-950">{catatan}</p>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-4 border-t border-pink-100 pt-4 text-xs text-rose-900/75">
            <span>
              Dilaporkan pada <strong>{formatTanggal(hasil.created_at)}</strong>{" "}
              • ♥ <strong>{hasil.jumlah_dukungan ?? 0}</strong> dukungan
            </span>

            <Link
              href={`/laporan/${encodeURIComponent(hasil.kode_laporan)}`}
              className="rounded-2xl bg-gradient-to-r from-pink-600 to-rose-600 px-5 py-2.5 text-sm font-semibold text-white shadow-2xs transition hover:from-pink-700 hover:to-rose-700"
            >
              Buka Detail &amp; Dukung →
            </Link>
          </div>
        </section>
      )}
    </div>
  );
}

export default function LacakPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-3xl">
          <div className="h-56 animate-pulse rounded-3xl border border-pink-200/80 bg-white/90 p-8" />
        </div>
      }
    >
      <LacakContent />
    </Suspense>
  );
}
"use client";

import { Suspense, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { supabasePublic } from "@/lib/supabase";

type KategoriRow = {
  id: string | number;
  nama: string;
};

type RawLaporanRow = Record<string, unknown> & {
  id: string | number;
  kode?: string | null;
  judul?: string | null;
  deskripsi?: string | null;
  lokasi?: string | null;
  kategori_id?: string | number | null;
  status?: string | null;
  jumlah_dukungan?: number | null;
  catatan_petugas?: string | null;
  nama_pelapor?: string | null;
  kontak_pelapor?: string | null;
  created_at?: string | null;
};

type DetailLaporan = {
  id: string;
  kode: string;
  judul: string;
  deskripsi: string;
  lokasi: string;
  kategoriNama: string;
  status: string;
  jumlahDukungan: number;
  catatanPetugas: string | null;
  pelapor: string | null;
  createdAt: string;
};

function getStatusLabel(status: string) {
  if (status === "diproses") return "Diproses";
  if (status === "selesai") return "Selesai";
  return "Baru";
}

function getStatusBadgeClass(status: string) {
  if (status === "selesai") {
    return "border-rose-300 bg-rose-100/90 text-rose-950";
  }
  if (status === "diproses") {
    return "border-rose-500 bg-rose-600 text-white";
  }
  return "border-rose-300 bg-rose-50 text-rose-800";
}

function formatTanggal(tanggal: string) {
  if (!tanggal) return "-";
  try {
    return new Intl.DateTimeFormat("id-ID", {
      day: "2-digit",
      month: "long",
      year: "numeric",
    }).format(new Date(tanggal));
  } catch {
    return tanggal;
  }
}

function cariNamaKategori(
  row: RawLaporanRow,
  kategoriList: KategoriRow[]
): string {
  if (typeof row.kategori === "string" && row.kategori.trim()) {
    return row.kategori;
  }
  if (row.kategori_id !== null && row.kategori_id !== undefined) {
    const targetId = String(row.kategori_id);
    const found = kategoriList.find((k) => String(k.id) === targetId);
    if (found && found.nama) {
      return String(found.nama);
    }
  }
  return "Fasilitas Sekolah";
}

function normalizeDetail(
  row: RawLaporanRow,
  kategoriList: KategoriRow[]
): DetailLaporan {
  const kodeTampil = String(
    row.kode ?? `LP-${String(row.id).padStart(4, "0")}`
  );

  const nama =
    typeof row.nama_pelapor === "string" && row.nama_pelapor.trim()
      ? row.nama_pelapor.trim()
      : "";
  const kontak =
    typeof row.kontak_pelapor === "string" && row.kontak_pelapor.trim()
      ? row.kontak_pelapor.trim()
      : "";

  const pelaporGabung =
    nama && kontak ? `${nama} (${kontak})` : nama || kontak || null;

  return {
    id: String(row.id),
    kode: kodeTampil,
    judul:
      typeof row.judul === "string" && row.judul.trim()
        ? row.judul
        : "Laporan Fasilitas Sekolah",
    deskripsi:
      typeof row.deskripsi === "string" && row.deskripsi.trim()
        ? row.deskripsi
        : "Uraian kondisi fasilitas yang dilaporkan.",
    lokasi:
      typeof row.lokasi === "string" && row.lokasi.trim()
        ? row.lokasi
        : "Lingkungan Sekolah",
    kategoriNama: cariNamaKategori(row, kategoriList),
    status: typeof row.status === "string" && row.status ? row.status : "baru",
    jumlahDukungan:
      typeof row.jumlah_dukungan === "number" ? row.jumlah_dukungan : 0,
    catatanPetugas:
      typeof row.catatan_petugas === "string" && row.catatan_petugas.trim()
        ? row.catatan_petugas
        : null,
    pelapor: pelaporGabung,
    createdAt: typeof row.created_at === "string" ? row.created_at : "",
  };
}

function DetailFallback() {
  return (
    <div className="space-y-4">
      <div className="h-9 w-44 animate-pulse rounded-lg bg-rose-100" />
      <div className="space-y-3 rounded-xl border border-rose-300/85 bg-white p-6 shadow-2xs">
        <div className="h-5 w-40 animate-pulse rounded bg-rose-100" />
        <div className="h-8 w-3/4 animate-pulse rounded bg-rose-50" />
        <div className="h-24 animate-pulse rounded-lg bg-rose-50/70" />
      </div>
    </div>
  );
}

function DetailLaporanContent() {
  const params = useParams();
  const rawParam = params?.kode;
  const kodeParam = decodeURIComponent(
    Array.isArray(rawParam) ? rawParam[0] ?? "" : rawParam ?? ""
  ).trim();

  const [detail, setDetail] = useState<DetailLaporan | null>(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [mendukung, setMendukung] = useState(false);
  const [pesanDukungan, setPesanDukungan] = useState<string | null>(null);

  const muatDetail = useCallback(async () => {
    setLoading(true);
    setErrorMsg(null);
    setPesanDukungan(null);

    try {
      const [{ data: katData }, { data: lapData, error: lapErr }] =
        await Promise.all([
          supabasePublic.from("kategori").select("*"),
          supabasePublic.from("laporan").select("*"),
        ]);

      if (lapErr) {
        setErrorMsg(lapErr.message);
        setDetail(null);
        setLoading(false);
        return;
      }

      const kategoriList = Array.isArray(katData)
        ? (katData as KategoriRow[])
        : [];
      const rows = Array.isArray(lapData) ? (lapData as RawLaporanRow[]) : [];

      const targetLower = kodeParam.toLowerCase();
      const cocok = rows.find((r) => {
        const kodeRow = String(r.kode ?? "").trim().toLowerCase();
        const idRow = String(r.id ?? "").trim().toLowerCase();
        const fallbackKode = `lp-${String(r.id ?? "").padStart(4, "0")}`;
        return (
          (kodeRow && kodeRow === targetLower) ||
          (idRow && idRow === targetLower) ||
          fallbackKode === targetLower
        );
      });

      if (!cocok) {
        setErrorMsg(
          `Laporan dengan kode "${kodeParam || "-"}" tidak ditemukan di database.`
        );
        setDetail(null);
      } else {
        setDetail(normalizeDetail(cocok, kategoriList));
      }
    } catch {
      setErrorMsg("Terjadi kesalahan jaringan saat memuat detail laporan.");
      setDetail(null);
    } finally {
      setLoading(false);
    }
  }, [kodeParam]);

  useEffect(() => {
    void muatDetail();
  }, [muatDetail]);

  async function handleBeriDukungan() {
    if (!detail || mendukung) return;
    setMendukung(true);
    setPesanDukungan(null);

    const nilaiBaru = detail.jumlahDukungan + 1;
    try {
      const { error } = await supabasePublic
        .from("laporan")
        .update({ jumlah_dukungan: nilaiBaru })
        .eq("id", detail.id);

      if (error) {
        setPesanDukungan(`Gagal menambahkan dukungan: ${error.message}`);
        return;
      }

      setDetail((prev) =>
        prev ? { ...prev, jumlahDukungan: nilaiBaru } : prev
      );
      setPesanDukungan("Terima kasih, dukungan Anda telah tercatat.");
    } catch {
      setPesanDukungan("Terjadi kesalahan saat menyimpan dukungan.");
    } finally {
      setMendukung(false);
    }
  }

  const tahapan = [
    { key: "baru", label: "Baru" },
    { key: "diproses", label: "Diproses" },
    { key: "selesai", label: "Selesai" },
  ];
  const urutanStatus: Record<string, number> = {
    baru: 0,
    diproses: 1,
    selesai: 2,
  };
  const levelAktif = detail ? urutanStatus[detail.status] ?? 0 : -1;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/laporan"
          className="inline-flex items-center justify-center rounded-lg border border-rose-300 bg-white px-4 py-2 text-xs font-bold text-rose-900 shadow-2xs transition hover:bg-rose-50"
        >
          ← Kembali ke Daftar Laporan
        </Link>

        <Link
          href="/lacak"
          className="inline-flex items-center justify-center rounded-lg border border-rose-300 bg-rose-50 px-4 py-2 text-xs font-bold text-rose-900 transition hover:bg-rose-100"
        >
          Lacak Kode Lain
        </Link>
      </div>

      {loading && <DetailFallback />}

      {!loading && errorMsg && (
        <section className="rounded-xl border border-rose-300/90 border-l-4 border-l-rose-500 bg-white p-6 text-center shadow-2xs sm:p-8">
          <p className="text-xs font-bold uppercase tracking-wider text-rose-600">
            Informasi Laporan
          </p>
          <h1 className="mt-1 text-xl font-bold text-rose-950">
            Gagal Memuat Detail Laporan
          </h1>
          <p className="mx-auto mt-2 max-w-xl text-sm text-rose-950/70">
            {errorMsg}
          </p>

          <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => void muatDetail()}
              className="inline-flex items-center justify-center rounded-lg bg-rose-600 px-5 py-2 text-xs font-bold text-white transition hover:bg-rose-700 sm:text-sm"
            >
              Coba Lagi
            </button>
            <Link
              href="/laporan"
              className="inline-flex items-center justify-center rounded-lg border border-rose-300 bg-rose-50 px-5 py-2 text-xs font-bold text-rose-900 transition hover:bg-rose-100 sm:text-sm"
            >
              Kembali ke Daftar
            </Link>
          </div>
        </section>
      )}

      {!loading && detail && (
        <section className="overflow-hidden rounded-xl border border-rose-300/90 border-l-4 border-l-rose-500 bg-white shadow-2xs">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-rose-200 bg-rose-100/75 px-6 py-4">
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="rounded border border-rose-300 bg-white px-2.5 py-0.5 font-mono text-xs font-bold text-rose-800">
                {detail.kode}
              </span>
              <span className="text-xs font-bold text-rose-950/80">
                {detail.kategoriNama}
              </span>
            </div>

            <span
              className={`rounded-md border px-3 py-1 text-xs font-bold ${getStatusBadgeClass(
                detail.status
              )}`}
            >
              {getStatusLabel(detail.status)}
            </span>
          </div>

          <div className="space-y-6 p-6 sm:p-7">
            <div className="space-y-2">
              <p className="text-xs font-bold uppercase tracking-wider text-rose-600">
                Rincian Pengaduan Fasilitas Sekolah
              </p>
              <h1 className="text-2xl font-bold tracking-tight text-rose-950">
                {detail.judul}
              </h1>
              <p className="text-sm leading-relaxed text-rose-950/75">
                {detail.deskripsi}
              </p>
            </div>

            <div className="grid grid-cols-1 gap-3 rounded-lg border border-rose-200/85 bg-rose-50/65 p-4 text-xs sm:grid-cols-2 lg:grid-cols-4">
              <div>
                <p className="font-semibold text-rose-900/65">
                  Lokasi / Ruangan
                </p>
                <p className="mt-1 font-bold text-rose-950">{detail.lokasi}</p>
              </div>
              <div>
                <p className="font-semibold text-rose-900/65">
                  Tanggal Dilaporkan
                </p>
                <p className="mt-1 font-bold text-rose-950">
                  {formatTanggal(detail.createdAt)}
                </p>
              </div>
              <div>
                <p className="font-semibold text-rose-900/65">
                  Jumlah Dukungan
                </p>
                <p className="mt-1 font-bold text-rose-950 tabular-nums">
                  {detail.jumlahDukungan} dukungan
                </p>
              </div>
              <div>
                <p className="font-semibold text-rose-900/65">Pelapor</p>
                <p className="mt-1 font-bold text-rose-950">
                  {detail.pelapor ?? "Warga Sekolah"}
                </p>
              </div>
            </div>

            <div className="space-y-2">
              <h2 className="text-xs font-bold uppercase tracking-wider text-rose-950/75">
                Progres Penanganan
              </h2>
              <div className="grid grid-cols-3 gap-2.5">
                {tahapan.map((t, idx) => {
                  const aktif = idx <= levelAktif;
                  return (
                    <div
                      key={t.key}
                      className={`rounded-lg border px-3 py-2.5 text-center text-xs font-bold ${
                        aktif
                          ? "border-rose-400 bg-rose-100/80 text-rose-950"
                          : "border-rose-200/70 bg-white text-rose-950/40"
                      }`}
                    >
                      {t.label}
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="rounded-lg border border-rose-200/85 bg-[#fff8fa] p-4">
              <h2 className="text-xs font-bold uppercase tracking-wider text-rose-900/80">
                Catatan Petugas Sarana &amp; Prasarana
              </h2>
              <p className="mt-1.5 text-sm leading-relaxed text-rose-950/80">
                {detail.catatanPetugas ??
                  "Belum ada catatan tindak lanjut dari petugas sarana prasarana."}
              </p>
            </div>

            {pesanDukungan && (
              <div className="rounded-lg border border-rose-300 bg-rose-50 px-4 py-2.5 text-xs font-semibold text-rose-950">
                {pesanDukungan}
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-rose-100 pt-5">
              <button
                type="button"
                onClick={() => void handleBeriDukungan()}
                disabled={mendukung}
                className="inline-flex items-center justify-center rounded-lg bg-rose-600 px-5 py-2.5 text-xs font-bold text-white transition hover:bg-rose-700 disabled:opacity-60 sm:text-sm"
              >
                {mendukung
                  ? "Menyimpan Dukungan..."
                  : `Beri Dukungan (${detail.jumlahDukungan})`}
              </button>

              <Link
                href="/lapor"
                className="inline-flex items-center justify-center rounded-lg border border-rose-300 bg-rose-50 px-4 py-2.5 text-xs font-bold text-rose-900 transition hover:bg-rose-100 sm:text-sm"
              >
                + Buat Laporan Baru
              </Link>
            </div>
          </div>
        </section>
      )}
    </div>
  );
}

export default function DetailLaporanPage() {
  return (
    <Suspense fallback={<DetailFallback />}>
      <DetailLaporanContent />
    </Suspense>
  );
}
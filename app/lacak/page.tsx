"use client";

import { FormEvent, useEffect, useState } from "react";
import Link from "next/link";
import { supabasePublic } from "@/lib/supabase";

type KategoriRow = {
  id: string | number;
  nama: string;
};

type RawLaporanRow = Record<string, unknown> & {
  id: string | number;
  kode?: string | null;
  kode_laporan?: string | null;
  judul?: string | null;
  deskripsi?: string | null;
  lokasi?: string | null;
  kategori_id?: string | number | null;
  status?: string | null;
  jumlah_dukungan?: number | null;
  catatan_petugas?: string | null;
  created_at?: string | null;
};

type HasilLaporan = {
  id: string;
  kode: string;
  judul: string;
  deskripsi: string;
  lokasi: string;
  kategoriNama: string;
  status: string;
  jumlahDukungan: number;
  catatanPetugas: string | null;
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
    const ditemukan = kategoriList.find((k) => String(k.id) === targetId);
    if (ditemukan && ditemukan.nama) {
      return String(ditemukan.nama);
    }
  }
  return "Fasilitas Sekolah";
}

function normalizeRow(
  row: RawLaporanRow,
  kategoriList: KategoriRow[]
): HasilLaporan {
  const kodeTampil = String(
    row.kode ??
      row.kode_laporan ??
      row.kode_tiket ??
      `LP-${String(row.id).padStart(4, "0")}`
  );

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
    createdAt: typeof row.created_at === "string" ? row.created_at : "",
  };
}

export default function LacakKodePage() {
  const [kodeInput, setKodeInput] = useState("");
  const [kategoriList, setKategoriList] = useState<KategoriRow[]>([]);
  const [hasil, setHasil] = useState<HasilLaporan | null>(null);
  const [searching, setSearching] = useState(false);
  const [sudahCari, setSudahCari] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [mendukung, setMendukung] = useState(false);

  useEffect(() => {
    let active = true;
    async function loadKategori() {
      const { data } = await supabasePublic.from("kategori").select("*");
      if (!active || !Array.isArray(data)) return;
      setKategoriList(data as KategoriRow[]);
    }
    void loadKategori();
    return () => {
      active = false;
    };
  }, []);

  async function cariKode(kodeTarget: string) {
    const bersih = kodeTarget.trim();
    setErrorMsg(null);
    setSudahCari(true);
    setHasil(null);

    if (!bersih) {
      setErrorMsg("Silakan masukkan kode laporan terlebih dahulu.");
      return;
    }

    setSearching(true);
    try {
      const { data, error } = await supabasePublic
        .from("laporan")
        .select("*")
        .ilike("kode", bersih)
        .limit(1);

      if (error) {
        setErrorMsg(`Gagal melacak laporan: ${error.message}`);
        return;
      }

      const list = Array.isArray(data) ? (data as RawLaporanRow[]) : [];
      if (list.length === 0) {
        setErrorMsg(
          `Kode laporan "${bersih.toUpperCase()}" tidak ditemukan. Periksa kembali penulisan kode.`
        );
        return;
      }

      setHasil(normalizeRow(list[0], kategoriList));
    } catch {
      setErrorMsg("Terjadi kesalahan saat menghubungi database.");
    } finally {
      setSearching(false);
    }
  }

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    await cariKode(kodeInput);
  }

  async function handlePilihContoh(kodeContoh: string) {
    setKodeInput(kodeContoh);
    await cariKode(kodeContoh);
  }

  async function handleBeriDukungan() {
    if (!hasil || mendukung) return;
    setMendukung(true);
    setErrorMsg(null);

    const nilaiBaru = hasil.jumlahDukungan + 1;
    try {
      const { error } = await supabasePublic
        .from("laporan")
        .update({ jumlah_dukungan: nilaiBaru })
        .eq("id", hasil.id);

      if (error) {
        setErrorMsg(`Gagal menambahkan dukungan: ${error.message}`);
        return;
      }

      setHasil((prev) =>
        prev ? { ...prev, jumlahDukungan: nilaiBaru } : prev
      );
    } catch {
      setErrorMsg("Terjadi kesalahan jaringan saat mengirim dukungan.");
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
  const levelAktif = hasil ? urutanStatus[hasil.status] ?? 0 : -1;

  return (
    <div className="space-y-6">
      {/* Kartu Pencarian Resmi */}
      <section className="rounded-xl border border-rose-300/90 border-l-4 border-l-rose-500 bg-white p-6 shadow-2xs sm:p-7">
        <div className="space-y-1.5">
          <p className="text-xs font-bold uppercase tracking-wider text-rose-600">
            Pelacakan Status Aduan Fasilitas
          </p>
          <h1 className="text-2xl font-bold tracking-tight text-rose-950 sm:text-[28px]">
            Lacak Status Laporan Anda
          </h1>
          <p className="max-w-2xl text-sm leading-relaxed text-rose-950/70">
            Masukkan kode laporan yang diperoleh setelah mengajukan pengaduan
            untuk melihat status penanganan, catatan petugas sarana prasarana,
            serta jumlah dukungan warga sekolah.
          </p>
        </div>

        <form
          onSubmit={handleSubmit}
          className="mt-5 flex flex-col gap-3 sm:flex-row"
        >
          <input
            type="text"
            value={kodeInput}
            onChange={(e) => setKodeInput(e.target.value)}
            placeholder="Contoh: LP-0001"
            aria-label="Kode Laporan"
            className="flex-1 rounded-lg border border-rose-300/90 bg-rose-50/40 px-4 py-2.5 font-mono text-sm font-semibold uppercase text-rose-950 placeholder:font-sans placeholder:font-normal placeholder:normal-case placeholder:text-rose-900/45 focus:border-rose-500 focus:bg-white focus:outline-none"
          />
          <button
            type="submit"
            disabled={searching}
            className="inline-flex shrink-0 items-center justify-center rounded-lg bg-rose-600 px-6 py-2.5 text-sm font-bold text-white transition hover:bg-rose-700 disabled:opacity-60"
          >
            {searching ? "Melacak..." : "Lacak Laporan"}
          </button>
        </form>

        <div className="mt-4 flex flex-wrap items-center gap-2 text-xs text-rose-950/65">
          <span className="font-semibold">Contoh kode uji coba:</span>
          {["LP-0001", "LP-0002", "LP-0004"].map((contoh) => (
            <button
              key={contoh}
              type="button"
              onClick={() => void handlePilihContoh(contoh)}
              className="rounded border border-rose-300 bg-rose-50 px-2.5 py-0.5 font-mono font-bold text-rose-800 transition hover:bg-rose-100"
            >
              {contoh}
            </button>
          ))}
        </div>
      </section>

      {/* Pesan Error / Tidak Ditemukan */}
      {errorMsg && (
        <div className="rounded-xl border border-rose-300 bg-rose-50 px-5 py-4 text-sm font-medium text-rose-950 shadow-2xs">
          {errorMsg}
        </div>
      )}

      {/* Hasil Pelacakan */}
      {hasil && (
        <section className="overflow-hidden rounded-xl border border-rose-300/90 bg-white shadow-2xs">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-rose-200 bg-rose-100/75 px-6 py-3.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded border border-rose-300 bg-white px-2.5 py-0.5 font-mono text-xs font-bold text-rose-800">
                {hasil.kode}
              </span>
              <span className="text-xs font-semibold text-rose-900/75">
                {hasil.kategoriNama}
              </span>
            </div>

            <span
              className={`rounded-md border px-3 py-1 text-xs font-bold ${getStatusBadgeClass(
                hasil.status
              )}`}
            >
              {getStatusLabel(hasil.status)}
            </span>
          </div>

          <div className="space-y-5 p-6">
            <div>
              <h2 className="text-lg font-bold text-rose-950">{hasil.judul}</h2>
              <p className="mt-1.5 text-sm leading-relaxed text-rose-950/75">
                {hasil.deskripsi}
              </p>
            </div>

            <div className="grid grid-cols-1 gap-3 rounded-lg border border-rose-200/80 bg-rose-50/60 p-4 text-xs sm:grid-cols-3">
              <div>
                <p className="font-semibold text-rose-900/65">Lokasi Fasilitas</p>
                <p className="mt-0.5 font-bold text-rose-950">{hasil.lokasi}</p>
              </div>
              <div>
                <p className="font-semibold text-rose-900/65">Tanggal Laporan</p>
                <p className="mt-0.5 font-bold text-rose-950">
                  {formatTanggal(hasil.createdAt)}
                </p>
              </div>
              <div>
                <p className="font-semibold text-rose-900/65">Total Dukungan</p>
                <p className="mt-0.5 font-bold text-rose-950 tabular-nums">
                  {hasil.jumlahDukungan} dukungan
                </p>
              </div>
            </div>

            {/* Indikator Tahapan Status */}
            <div className="space-y-2">
              <p className="text-xs font-bold uppercase tracking-wider text-rose-950/75">
                Tahapan Penanganan
              </p>
              <div className="grid grid-cols-3 gap-2">
                {tahapan.map((t, idx) => {
                  const aktif = idx <= levelAktif;
                  return (
                    <div
                      key={t.key}
                      className={`rounded-lg border px-3 py-2 text-center text-xs font-bold ${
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

            {/* Catatan Petugas */}
            <div className="rounded-lg border border-rose-200/80 bg-[#fff9fb] p-4">
              <p className="text-xs font-bold uppercase tracking-wider text-rose-900/75">
                Catatan Petugas Sarana &amp; Prasarana
              </p>
              <p className="mt-1 text-sm text-rose-950/80">
                {hasil.catatanPetugas ??
                  "Belum ada catatan tindak lanjut dari petugas."}
              </p>
            </div>

            {/* Aksi Dukungan & Detail */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-rose-100 pt-4">
              <button
                type="button"
                onClick={() => void handleBeriDukungan()}
                disabled={mendukung}
                className="inline-flex items-center justify-center rounded-lg border border-rose-300 bg-rose-50 px-4 py-2 text-xs font-bold text-rose-900 transition hover:bg-rose-100 disabled:opacity-60 sm:text-sm"
              >
                {mendukung
                  ? "Menyimpan Dukungan..."
                  : `Beri Dukungan (${hasil.jumlahDukungan})`}
              </button>

              <Link
                href={`/laporan/${encodeURIComponent(hasil.kode)}`}
                className="inline-flex items-center justify-center rounded-lg bg-rose-600 px-4 py-2 text-xs font-bold text-white transition hover:bg-rose-700 sm:text-sm"
              >
                Buka Halaman Detail →
              </Link>
            </div>
          </div>
        </section>
      )}

      {!hasil && !errorMsg && !sudahCari && (
        <div className="rounded-xl border border-rose-200/85 bg-white px-6 py-8 text-center text-xs text-rose-950/60 shadow-2xs sm:text-sm">
          Ketik kode laporan pada kolom di atas atau klik salah satu contoh kode
          untuk melihat status penanganan.
        </div>
      )}
    </div>
  );
}
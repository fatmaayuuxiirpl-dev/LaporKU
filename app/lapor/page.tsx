"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { supabasePublic } from "@/lib/supabase";

type KategoriOption = {
  id: string;
  nama: string;
  slug: string;
};

type SubmittedReport = {
  id: string;
  kode_laporan: string;
  judul: string;
  lokasi: string;
  status: string;
};

function generateKodeLaporan() {
  const now = new Date();
  const yy = String(now.getFullYear()).slice(-2);
  const mm = String(now.getMonth() + 1).padStart(2, "0");
  const dd = String(now.getDate()).padStart(2, "0");
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let randomPart = "";
  for (let i = 0; i < 4; i += 1) {
    randomPart += chars[Math.floor(Math.random() * chars.length)];
  }
  return `LPR-${yy}${mm}${dd}-${randomPart}`;
}

export default function BuatLaporanPage() {
  const [kategoriList, setKategoriList] = useState<KategoriOption[]>([]);
  const [loadingKategori, setLoadingKategori] = useState(true);

  const [judul, setJudul] = useState("");
  const [kategoriId, setKategoriId] = useState("");
  const [lokasi, setLokasi] = useState("");
  const [deskripsi, setDeskripsi] = useState("");
  const [namaPelapor, setNamaPelapor] = useState("");
  const [kontakPelapor, setKontakPelapor] = useState("");

  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState<SubmittedReport | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    let active = true;
    async function loadKategori() {
      setLoadingKategori(true);
      const { data, error } = await supabasePublic
        .from("kategori")
        .select("id, nama, slug")
        .order("nama", { ascending: true });

      if (!active) return;
      if (!error && data && data.length > 0) {
        const rows = data as KategoriOption[];
        setKategoriList(rows);
        setKategoriId((prev) => prev || rows[0].id);
      }
      setLoadingKategori(false);
    }

    loadKategori();
    return () => {
      active = false;
    };
  }, []);

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setErrorMsg(null);
    setCopied(false);

    const trimmedJudul = judul.trim();
    const trimmedLokasi = lokasi.trim();
    const trimmedDeskripsi = deskripsi.trim();
    const trimmedNama = namaPelapor.trim();
    const trimmedKontak = kontakPelapor.trim();

    if (trimmedJudul.length < 5) {
      setErrorMsg("Judul laporan minimal 5 karakter agar mudah dipahami.");
      return;
    }
    if (!kategoriId) {
      setErrorMsg("Silakan pilih kategori kerusakan fasilitas terlebih dahulu.");
      return;
    }
    if (trimmedLokasi.length < 2) {
      setErrorMsg("Lokasi kerusakan wajib diisi (contoh: Ruang Kelas X RPL 1).");
      return;
    }
    if (trimmedDeskripsi.length < 10) {
      setErrorMsg("Deskripsi kerusakan minimal 10 karakter.");
      return;
    }

    setSubmitting(true);

    try {
      const kodeBaru = generateKodeLaporan();

      const payload: Record<string, unknown> = {
        kode_laporan: kodeBaru,
        judul: trimmedJudul,
        kategori_id: kategoriId,
        lokasi: trimmedLokasi,
        deskripsi: trimmedDeskripsi,
        status: "baru",
        jumlah_dukungan: 0,
      };

      if (trimmedNama) payload.nama_pelapor = trimmedNama;
      if (trimmedKontak) payload.kontak_pelapor = trimmedKontak;

      const { data, error } = await supabasePublic
        .from("laporan")
        .insert(payload)
        .select("id, kode_laporan, judul, lokasi, status")
        .single();

      if (error) {
        setErrorMsg(
          error.message ||
            "Gagal mengirim laporan ke database. Periksa kembali isian kamu."
        );
        setSubmitting(false);
        return;
      }

      setSubmitted(data as SubmittedReport);
      setJudul("");
      setLokasi("");
      setDeskripsi("");
      setNamaPelapor("");
      setKontakPelapor("");
    } catch {
      setErrorMsg("Terjadi kesalahan jaringan saat mengirim laporan.");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleCopyKode(kode: string) {
    try {
      await navigator.clipboard.writeText(kode);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  }

  return (
    <div className="mx-auto max-w-3xl space-y-8">
      {/* Header */}
      <section className="rounded-3xl border border-pink-200/90 bg-gradient-to-br from-white via-pink-50/70 to-rose-100/60 p-6 shadow-2xs sm:p-8">
        <span className="inline-block rounded-full border border-pink-200 bg-white px-3.5 py-1 text-xs font-semibold text-pink-800">
          Formulir Pengaduan Sarpras
        </span>
        <h1 className="mt-3 text-2xl font-extrabold tracking-tight text-pink-950 sm:text-3xl">
          Buat Laporan Kerusakan Baru
        </h1>
        <p className="mt-1.5 text-sm leading-relaxed text-rose-950/75">
          Isi detail kerusakan fasilitas sekolah di bawah ini. Setelah terkirim,
          kamu akan mendapatkan <strong>kode laporan unik</strong> untuk memantau
          status penanganan kapan saja.
        </p>
      </section>

      {/* Kartu Konfirmasi Sukses */}
      {submitted && (
        <section className="rounded-3xl border border-emerald-200 bg-gradient-to-br from-emerald-50/90 via-white to-pink-50/50 p-6 shadow-sm sm:p-8">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="rounded-full bg-emerald-100 px-3 py-1 text-xs font-bold text-emerald-900">
              ✓ Laporan Berhasil Dikirim
            </span>
            <span className="text-xs font-semibold text-rose-900/70">
              Status awal: Baru
            </span>
          </div>

          <h2 className="mt-3 text-lg font-extrabold text-pink-950">
            {submitted.judul}
          </h2>
          <p className="mt-1 text-xs text-rose-900/75">
            Lokasi: <strong>{submitted.lokasi}</strong>
          </p>

          <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-pink-200 bg-white p-4">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-rose-900/65">
                Kode Unik Laporan Kamu
              </p>
              <p className="mt-0.5 font-mono text-xl font-extrabold text-pink-700">
                {submitted.kode_laporan}
              </p>
            </div>

            <button
              type="button"
              onClick={() => handleCopyKode(submitted.kode_laporan)}
              className="rounded-xl border border-pink-200 bg-pink-50 px-4 py-2 text-xs font-bold text-pink-900 transition hover:bg-pink-100"
            >
              {copied ? "✓ Tersalin" : "Salin Kode"}
            </button>
          </div>

          <div className="mt-5 flex flex-wrap gap-3">
            <Link
              href={`/laporan/${encodeURIComponent(submitted.kode_laporan)}`}
              className="rounded-2xl bg-gradient-to-r from-pink-600 to-rose-600 px-5 py-2.5 text-sm font-semibold text-white shadow-2xs transition hover:from-pink-700 hover:to-rose-700"
            >
              Lihat Detail &amp; Dukung →
            </Link>
            <Link
              href="/lacak"
              className="rounded-2xl border border-pink-200 bg-white px-4 py-2.5 text-sm font-semibold text-pink-950 transition hover:bg-pink-50"
            >
              Lacak Laporan
            </Link>
            <button
              type="button"
              onClick={() => setSubmitted(null)}
              className="rounded-2xl px-4 py-2.5 text-sm font-semibold text-rose-800 hover:bg-pink-100/70"
            >
              Buat Laporan Lain
            </button>
          </div>
        </section>
      )}

      {/* Formulir Input */}
      <form
        onSubmit={handleSubmit}
        className="space-y-5 rounded-3xl border border-pink-200/85 bg-white/95 p-6 shadow-2xs sm:p-8"
      >
        {errorMsg && (
          <div
            role="alert"
            className="rounded-2xl border border-rose-300 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-900"
          >
            {errorMsg}
          </div>
        )}

        <div className="space-y-1.5">
          <label
            htmlFor="judul"
            className="block text-sm font-bold text-pink-950"
          >
            Judul Kerusakan <span className="text-rose-600">*</span>
          </label>
          <input
            id="judul"
            name="judul"
            type="text"
            required
            value={judul}
            onChange={(e) => setJudul(e.target.value)}
            placeholder="Contoh: LCD Proyektor Lab Komputer 2 buram"
            className="w-full rounded-2xl border border-pink-200 bg-[#fffafd] px-4 py-3 text-sm text-pink-950 placeholder:text-rose-900/40 focus:border-pink-500 focus:bg-white focus:outline-none focus:ring-4 focus:ring-pink-100"
          />
        </div>

        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
          <div className="space-y-1.5">
            <label
              htmlFor="kategori"
              className="block text-sm font-bold text-pink-950"
            >
              Kategori Fasilitas <span className="text-rose-600">*</span>
            </label>
            <select
              id="kategori"
              name="kategori"
              required
              disabled={loadingKategori || kategoriList.length === 0}
              value={kategoriId}
              onChange={(e) => setKategoriId(e.target.value)}
              className="w-full rounded-2xl border border-pink-200 bg-[#fffafd] px-4 py-3 text-sm text-pink-950 focus:border-pink-500 focus:bg-white focus:outline-none focus:ring-4 focus:ring-pink-100 disabled:opacity-60"
            >
              {loadingKategori ? (
                <option value="">Memuat kategori...</option>
              ) : kategoriList.length === 0 ? (
                <option value="">Kategori belum tersedia</option>
              ) : (
                kategoriList.map((kat) => (
                  <option key={kat.id} value={kat.id}>
                    {kat.nama}
                  </option>
                ))
              )}
            </select>
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="lokasi"
              className="block text-sm font-bold text-pink-950"
            >
              Lokasi / Ruangan <span className="text-rose-600">*</span>
            </label>
            <input
              id="lokasi"
              name="lokasi"
              type="text"
              required
              value={lokasi}
              onChange={(e) => setLokasi(e.target.value)}
              placeholder="Contoh: Ruang XII RPL 1 / Lantai 2"
              className="w-full rounded-2xl border border-pink-200 bg-[#fffafd] px-4 py-3 text-sm text-pink-950 placeholder:text-rose-900/40 focus:border-pink-500 focus:bg-white focus:outline-none focus:ring-4 focus:ring-pink-100"
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <label
            htmlFor="deskripsi"
            className="block text-sm font-bold text-pink-950"
          >
            Deskripsi Kerusakan <span className="text-rose-600">*</span>
          </label>
          <textarea
            id="deskripsi"
            name="deskripsi"
            rows={4}
            required
            value={deskripsi}
            onChange={(e) => setDeskripsi(e.target.value)}
            placeholder="Jelaskan kondisi kerusakan, sejak kapan terjadi, serta dampaknya terhadap kegiatan belajar..."
            className="w-full rounded-2xl border border-pink-200 bg-[#fffafd] px-4 py-3 text-sm text-pink-950 placeholder:text-rose-900/40 focus:border-pink-500 focus:bg-white focus:outline-none focus:ring-4 focus:ring-pink-100"
          />
        </div>

        <div className="grid grid-cols-1 gap-5 border-t border-pink-100 pt-5 sm:grid-cols-2">
          <div className="space-y-1.5">
            <label
              htmlFor="nama_pelapor"
              className="block text-sm font-bold text-pink-950"
            >
              Nama Pelapor{" "}
              <span className="text-xs font-normal text-rose-900/60">
                (opsional)
              </span>
            </label>
            <input
              id="nama_pelapor"
              name="nama_pelapor"
              type="text"
              value={namaPelapor}
              onChange={(e) => setNamaPelapor(e.target.value)}
              placeholder="Contoh: Fatma Ayu"
              className="w-full rounded-2xl border border-pink-200 bg-[#fffafd] px-4 py-3 text-sm text-pink-950 placeholder:text-rose-900/40 focus:border-pink-500 focus:bg-white focus:outline-none focus:ring-4 focus:ring-pink-100"
            />
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="kontak_pelapor"
              className="block text-sm font-bold text-pink-950"
            >
              Kelas / Kontak{" "}
              <span className="text-xs font-normal text-rose-900/60">
                (opsional)
              </span>
            </label>
            <input
              id="kontak_pelapor"
              name="kontak_pelapor"
              type="text"
              value={kontakPelapor}
              onChange={(e) => setKontakPelapor(e.target.value)}
              placeholder="Contoh: XII RPL 1"
              className="w-full rounded-2xl border border-pink-200 bg-[#fffafd] px-4 py-3 text-sm text-pink-950 placeholder:text-rose-900/40 focus:border-pink-500 focus:bg-white focus:outline-none focus:ring-4 focus:ring-pink-100"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-end gap-3 pt-2">
          <Link
            href="/laporan"
            className="rounded-2xl border border-pink-200 bg-white px-5 py-3 text-sm font-semibold text-pink-950 transition hover:bg-pink-50"
          >
            Batal
          </Link>
          <button
            type="submit"
            disabled={submitting || loadingKategori}
            className="rounded-2xl bg-gradient-to-r from-pink-600 to-rose-600 px-6 py-3 text-sm font-semibold text-white shadow-md shadow-pink-200/80 transition hover:from-pink-700 hover:to-rose-700 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {submitting ? "Mengirim Laporan..." : "Kirim Laporan"}
          </button>
        </div>
      </form>
    </div>
  );
}
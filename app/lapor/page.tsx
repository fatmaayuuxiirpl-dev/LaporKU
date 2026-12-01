"use client";

import { FormEvent, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { supabasePublic } from "@/lib/supabase";

type KategoriOption = {
  id: string;
  nama: string;
  isFallback?: boolean;
};

const KATEGORI_BAWAAN: KategoriOption[] = [
  { id: "fallback-kelas", nama: "Ruang Kelas & Meubelair", isFallback: true },
  { id: "fallback-listrik", nama: "Listrik & Pencahayaan", isFallback: true },
  { id: "fallback-sanitasi", nama: "Sanitasi & Air Bersih", isFallback: true },
  { id: "fallback-lab", nama: "Laboratorium & Perangkat IT", isFallback: true },
  { id: "fallback-gedung", nama: "Gedung & Lingkungan Sekolah", isFallback: true },
];

function buatKodeLaporan(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  const rand = Math.floor(1000 + Math.random() * 9000);
  return `LPR-${y}${m}${d}-${rand}`;
}

export default function BuatLaporanPage() {
  const router = useRouter();

  const [kategoriList, setKategoriList] = useState<KategoriOption[]>(KATEGORI_BAWAAN);
  const [loadingKategori, setLoadingKategori] = useState(true);

  const [judul, setJudul] = useState("");
  const [kategoriId, setKategoriId] = useState("");
  const [lokasi, setLokasi] = useState("");
  const [deskripsi, setDeskripsi] = useState("");
  const [namaPelapor, setNamaPelapor] = useState("");
  const [kontakPelapor, setKontakPelapor] = useState("");

  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [kodeBerhasil, setKodeBerhasil] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    async function loadKategori() {
      setLoadingKategori(true);
      try {
        const { data, error } = await supabasePublic
          .from("kategori")
          .select("id, nama")
          .order("nama", { ascending: true });

        if (!active) return;

        if (!error && Array.isArray(data) && data.length > 0) {
          const parsed = data as KategoriOption[];
          setKategoriList(parsed);
          setKategoriId((prev) => prev || parsed[0].id);
        } else {
          setKategoriList(KATEGORI_BAWAAN);
          setKategoriId((prev) => prev || KATEGORI_BAWAAN[0].id);
        }
      } catch {
        if (!active) return;
        setKategoriList(KATEGORI_BAWAAN);
        setKategoriId((prev) => prev || KATEGORI_BAWAAN[0].id);
      } finally {
        if (active) setLoadingKategori(false);
      }
    }

    void loadKategori();
    return () => {
      active = false;
    };
  }, []);

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setErrorMsg(null);
    setKodeBerhasil(null);

    const judulTrim = judul.trim();
    const lokasiTrim = lokasi.trim();
    const deskripsiTrim = deskripsi.trim();

    if (!judulTrim || !lokasiTrim || !deskripsiTrim) {
      setErrorMsg(
        "Judul kerusakan, lokasi/ruangan, dan deskripsi kerusakan wajib diisi."
      );
      return;
    }

    const selectedKat = kategoriList.find((k) => k.id === kategoriId);
    const validKategoriId =
      selectedKat && !selectedKat.isFallback ? selectedKat.id : null;

    const kodeBaru = buatKodeLaporan();
    const namaTrim = namaPelapor.trim() || null;
    const kontakTrim = kontakPelapor.trim() || null;

    const deskripsiLengkap =
      !validKategoriId && selectedKat
        ? `[Kategori: ${selectedKat.nama}] ${deskripsiTrim}`
        : deskripsiTrim;

    setSubmitting(true);

    try {
      const payloadUtama: Record<string, unknown> = {
        kode_laporan: kodeBaru,
        judul: judulTrim,
        kategori_id: validKategoriId,
        lokasi: lokasiTrim,
        deskripsi: deskripsiLengkap,
        status: "baru",
        jumlah_dukungan: 0,
      };

      if (namaTrim) payloadUtama.nama_pelapor = namaTrim;
      if (kontakTrim) payloadUtama.kontak_pelapor = kontakTrim;

      let { error } = await supabasePublic.from("laporan").insert(payloadUtama);

      // Fallback jika kolom kode_laporan atau kolom opsional tidak ada di schema
      if (error) {
        const payloadAlternatif: Record<string, unknown> = {
          kode: kodeBaru,
          judul: judulTrim,
          kategori_id: validKategoriId,
          lokasi: lokasiTrim,
          deskripsi: deskripsiLengkap,
          status: "baru",
          jumlah_dukungan: 0,
        };

        const retry1 = await supabasePublic
          .from("laporan")
          .insert(payloadAlternatif);

        if (retry1.error) {
          const payloadMinimal: Record<string, unknown> = {
            judul: judulTrim,
            lokasi: lokasiTrim,
            deskripsi: deskripsiLengkap,
            status: "baru",
          };
          if (validKategoriId) payloadMinimal.kategori_id = validKategoriId;

          const retry2 = await supabasePublic
            .from("laporan")
            .insert(payloadMinimal);

          error = retry2.error;
        } else {
          error = null;
        }
      }

      if (error) {
        setErrorMsg(`Gagal menyimpan laporan: ${error.message}`);
        setSubmitting(false);
        return;
      }

      setKodeBerhasil(kodeBaru);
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

  return (
    <div className="space-y-6">
      {/* Header Formulir Resmi */}
      <section className="rounded-xl border border-rose-200/90 border-l-4 border-l-rose-500 bg-white p-6 shadow-2xs sm:p-7">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div className="space-y-1.5">
            <p className="text-xs font-bold uppercase tracking-wider text-rose-600">
              Formulir Layanan Sarana &amp; Prasarana Sekolah
            </p>
            <h1 className="text-2xl font-bold tracking-tight text-rose-950 sm:text-[28px]">
              Buat Laporan Kerusakan Fasilitas
            </h1>
            <p className="max-w-2xl text-sm leading-relaxed text-rose-950/70">
              Sampaikan informasi kerusakan sarana atau prasarana sekolah secara
              jelas. Setelah terkirim, sistem akan menerbitkan kode laporan untuk
              memantau tindak lanjut.
            </p>
          </div>

          <Link
            href="/laporan"
            className="inline-flex w-fit shrink-0 items-center justify-center rounded-lg border border-rose-200 bg-rose-50 px-4 py-2 text-xs font-bold text-rose-900 transition hover:bg-rose-100"
          >
            ← Kembali ke Daftar Laporan
          </Link>
        </div>
      </section>

      {/* Notifikasi Berhasil */}
      {kodeBerhasil && (
        <section className="rounded-xl border border-rose-300 border-l-4 border-l-rose-500 bg-rose-50/70 p-5 shadow-2xs sm:p-6">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div className="space-y-1">
              <p className="text-xs font-bold uppercase tracking-wider text-rose-700">
                Laporan Berhasil Diterima
              </p>
              <h2 className="text-base font-bold text-rose-950">
                Kode Laporan Anda:{" "}
                <span className="rounded border border-rose-300 bg-white px-2.5 py-0.5 font-mono text-sm text-rose-800">
                  {kodeBerhasil}
                </span>
              </h2>
              <p className="text-xs text-rose-950/75">
                Simpan kode tersebut untuk melacak progres perbaikan atau melihat
                detail aduan di daftar laporan.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <Link
                href={`/laporan/${encodeURIComponent(kodeBerhasil)}`}
                className="inline-flex items-center justify-center rounded-lg bg-rose-600 px-4 py-2 text-xs font-bold text-white transition hover:bg-rose-700"
              >
                Lihat Detail Laporan
              </Link>
              <Link
                href="/laporan"
                className="inline-flex items-center justify-center rounded-lg border border-rose-300 bg-white px-4 py-2 text-xs font-bold text-rose-900 transition hover:bg-rose-50"
              >
                Ke Daftar Laporan
              </Link>
            </div>
          </div>
        </section>
      )}

      {/* Notifikasi Error */}
      {errorMsg && (
        <div className="rounded-xl border border-rose-300 bg-rose-50 px-5 py-3.5 text-sm font-medium text-rose-950">
          {errorMsg}
        </div>
      )}

      {/* Form Input Laporan */}
      <form
        onSubmit={handleSubmit}
        className="overflow-hidden rounded-xl border border-rose-200/90 bg-white shadow-2xs"
      >
        <div className="border-b border-rose-200/80 bg-[#fff5f8] px-6 py-3.5">
          <h2 className="text-xs font-bold uppercase tracking-wider text-rose-950">
            Data Kerusakan &amp; Identitas Pelapor
          </h2>
        </div>

        <div className="space-y-5 p-6 sm:p-7">
          {/* Judul Kerusakan */}
          <div className="space-y-1.5">
            <label
              htmlFor="judul"
              className="block text-sm font-bold text-rose-950"
            >
              Judul Kerusakan <span className="text-rose-600">*</span>
            </label>
            <input
              id="judul"
              type="text"
              required
              value={judul}
              onChange={(e) => setJudul(e.target.value)}
              placeholder="Contoh: LCD Proyektor Lab Komputer 2 buram atau tidak menyala"
              className="w-full rounded-lg border border-rose-200/90 bg-[#fffdfd] px-3.5 py-2.5 text-sm text-rose-950 placeholder:text-rose-950/40 focus:border-rose-500 focus:bg-white focus:outline-none"
            />
          </div>

          {/* Kategori & Lokasi */}
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label
                htmlFor="kategori"
                className="block text-sm font-bold text-rose-950"
              >
                Kategori Fasilitas <span className="text-rose-600">*</span>
              </label>
              <select
                id="kategori"
                value={kategoriId}
                onChange={(e) => setKategoriId(e.target.value)}
                disabled={loadingKategori}
                className="w-full rounded-lg border border-rose-200/90 bg-[#fffdfd] px-3.5 py-2.5 text-sm font-medium text-rose-950 focus:border-rose-500 focus:bg-white focus:outline-none disabled:opacity-60"
              >
                {kategoriList.map((kat) => (
                  <option key={kat.id} value={kat.id}>
                    {kat.nama}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="lokasi"
                className="block text-sm font-bold text-rose-950"
              >
                Lokasi / Ruangan <span className="text-rose-600">*</span>
              </label>
              <input
                id="lokasi"
                type="text"
                required
                value={lokasi}
                onChange={(e) => setLokasi(e.target.value)}
                placeholder="Contoh: Ruang XII RPL 1 / Gedung B Lantai 2"
                className="w-full rounded-lg border border-rose-200/90 bg-[#fffdfd] px-3.5 py-2.5 text-sm text-rose-950 placeholder:text-rose-950/40 focus:border-rose-500 focus:bg-white focus:outline-none"
              />
            </div>
          </div>

          {/* Deskripsi Kerusakan */}
          <div className="space-y-1.5">
            <label
              htmlFor="deskripsi"
              className="block text-sm font-bold text-rose-950"
            >
              Deskripsi Kerusakan <span className="text-rose-600">*</span>
            </label>
            <textarea
              id="deskripsi"
              rows={4}
              required
              value={deskripsi}
              onChange={(e) => setDeskripsi(e.target.value)}
              placeholder="Jelaskan kondisi kerusakan, sejak kapan diketahui, serta dampaknya terhadap kegiatan belajar mengajar..."
              className="w-full rounded-lg border border-rose-200/90 bg-[#fffdfd] px-3.5 py-2.5 text-sm leading-relaxed text-rose-950 placeholder:text-rose-950/40 focus:border-rose-500 focus:bg-white focus:outline-none"
            />
          </div>

          {/* Identitas Opsional */}
          <div className="grid grid-cols-1 gap-5 border-t border-rose-100 pt-5 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label
                htmlFor="namaPelapor"
                className="block text-sm font-bold text-rose-950"
              >
                Nama Pelapor{" "}
                <span className="text-xs font-normal text-rose-950/55">
                  (opsional)
                </span>
              </label>
              <input
                id="namaPelapor"
                type="text"
                value={namaPelapor}
                onChange={(e) => setNamaPelapor(e.target.value)}
                placeholder="Contoh: Fatma Ayu"
                className="w-full rounded-lg border border-rose-200/90 bg-[#fffdfd] px-3.5 py-2.5 text-sm text-rose-950 placeholder:text-rose-950/40 focus:border-rose-500 focus:bg-white focus:outline-none"
              />
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="kontakPelapor"
                className="block text-sm font-bold text-rose-950"
              >
                Kelas / Kontak{" "}
                <span className="text-xs font-normal text-rose-950/55">
                  (opsional)
                </span>
              </label>
              <input
                id="kontakPelapor"
                type="text"
                value={kontakPelapor}
                onChange={(e) => setKontakPelapor(e.target.value)}
                placeholder="Contoh: XII RPL 1"
                className="w-full rounded-lg border border-rose-200/90 bg-[#fffdfd] px-3.5 py-2.5 text-sm text-rose-950 placeholder:text-rose-950/40 focus:border-rose-500 focus:bg-white focus:outline-none"
              />
            </div>
          </div>

          {/* Tombol Aksi */}
          <div className="flex flex-wrap items-center justify-end gap-3 border-t border-rose-100 pt-5">
            <button
              type="button"
              onClick={() => router.push("/laporan")}
              disabled={submitting}
              className="inline-flex items-center justify-center rounded-lg border border-rose-200 bg-white px-5 py-2.5 text-sm font-semibold text-rose-900 transition hover:bg-rose-50 disabled:opacity-50"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center justify-center rounded-lg bg-rose-600 px-5 py-2.5 text-sm font-bold text-white transition hover:bg-rose-700 disabled:opacity-60"
            >
              {submitting ? "Mengirim Laporan..." : "Kirim Laporan"}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}
"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { supabasePublic } from "@/lib/supabase";

type KategoriInfo = {
  id: string;
  nama: string;
  slug: string;
};

type AdminLaporanDetail = {
  id: string;
  kode_laporan: string;
  judul: string;
  deskripsi: string;
  lokasi: string;
  kategori_id: string | null;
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

function getKategoriNama(kategori: AdminLaporanDetail["kategori"]): string {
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
        className: "border-amber-200 bg-amber-50 text-amber-800",
      };
    case "selesai":
      return {
        label: "Selesai",
        className: "border-emerald-200 bg-emerald-50 text-emerald-800",
      };
    default:
      return {
        label: "Baru",
        className: "border-pink-200 bg-pink-50 text-pink-800",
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

export default function KelolaDetailLaporanAdminPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const laporanId = params?.id ? decodeURIComponent(params.id) : "";

  const [laporan, setLaporan] = useState<AdminLaporanDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [retryCount, setRetryCount] = useState(0);

  const [statusForm, setStatusForm] = useState<string>("baru");
  const [catatanForm, setCatatanForm] = useState<string>("");
  const [catatanFieldName, setCatatanFieldName] = useState<
    "tanggapan" | "catatan_admin"
  >("tanggapan");

  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [saveMessage, setSaveMessage] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  useEffect(() => {
    let active = true;

    async function runFetch() {
      if (!laporanId) {
        if (!active) return;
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
          .eq("id", laporanId)
          .maybeSingle();

        if (!active) return;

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
          if (!active) return;
          if (kat) kategoriData = kat as KategoriInfo;
        }

        const row: AdminLaporanDetail = {
          ...(data as AdminLaporanDetail),
          kategori: kategoriData,
        };

        setLaporan(row);
        setStatusForm(row.status || "baru");

        if ("tanggapan" in data) {
          setCatatanFieldName("tanggapan");
          setCatatanForm(row.tanggapan ?? "");
        } else if ("catatan_admin" in data) {
          setCatatanFieldName("catatan_admin");
          setCatatanForm(row.catatan_admin ?? "");
        } else {
          setCatatanFieldName("tanggapan");
          setCatatanForm(row.tanggapan ?? row.catatan_admin ?? "");
        }
      } catch {
        if (!active) return;
        setErrorMsg("Terjadi kesalahan jaringan saat mengambil data laporan.");
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    void runFetch();
    return () => {
      active = false;
    };
  }, [laporanId, retryCount]);

  async function handleSave(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!laporan || saving) return;

    setSaving(true);
    setSaveMessage(null);

    const trimmedCatatan = catatanForm.trim();
    const updatePayload: Record<string, unknown> = {
      status: statusForm,
      [catatanFieldName]: trimmedCatatan || null,
    };

    try {
      let { data, error } = await supabasePublic
        .from("laporan")
        .update(updatePayload)
        .eq("id", laporan.id)
        .select("*")
        .single();

      if (error && catatanFieldName === "tanggapan") {
        const fallbackRes = await supabasePublic
          .from("laporan")
          .update({
            status: statusForm,
            catatan_admin: trimmedCatatan || null,
          })
          .eq("id", laporan.id)
          .select("*")
          .single();

        if (!fallbackRes.error && fallbackRes.data) {
          error = null;
          data = fallbackRes.data;
          setCatatanFieldName("catatan_admin");
        }
      }

      if (error) {
        setSaveMessage({
          type: "error",
          text: error.message || "Gagal menyimpan perubahan penanganan.",
        });
        setSaving(false);
        return;
      }

      setLaporan((prev) =>
        prev
          ? {
              ...prev,
              ...(data as Partial<AdminLaporanDetail>),
              status: statusForm,
              tanggapan:
                catatanFieldName === "tanggapan"
                  ? trimmedCatatan || null
                  : prev.tanggapan,
              catatan_admin:
                catatanFieldName === "catatan_admin"
                  ? trimmedCatatan || null
                  : prev.catatan_admin,
            }
          : prev
      );

      setSaveMessage({
        type: "success",
        text: "Perubahan status dan catatan penanganan berhasil disimpan.",
      });
    } catch {
      setSaveMessage({
        type: "error",
        text: "Terjadi kesalahan jaringan saat menyimpan perubahan.",
      });
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete() {
    if (!laporan || deleting) return;

    const yakin = window.confirm(
      `Hapus laporan "${laporan.kode_laporan} — ${laporan.judul}" secara permanen?`
    );
    if (!yakin) return;

    setDeleting(true);
    setSaveMessage(null);

    try {
      const { error } = await supabasePublic
        .from("laporan")
        .delete()
        .eq("id", laporan.id);

      if (error) {
        setSaveMessage({
          type: "error",
          text: error.message || "Gagal menghapus laporan.",
        });
        setDeleting(false);
        return;
      }

      router.push("/admin/laporan");
      router.refresh();
    } catch {
      setSaveMessage({
        type: "error",
        text: "Terjadi kesalahan jaringan saat menghapus laporan.",
      });
      setDeleting(false);
    }
  }

  if (loading) {
    return (
      <div className="mx-auto max-w-4xl space-y-6">
        <div className="h-44 animate-pulse rounded-3xl border border-pink-200/80 bg-white/90 p-8" />
        <div className="h-72 animate-pulse rounded-3xl border border-pink-200/80 bg-white/90 p-8" />
      </div>
    );
  }

  if (errorMsg) {
    return (
      <div className="mx-auto max-w-3xl rounded-3xl border border-rose-300 bg-rose-50/90 p-8 text-center">
        <h1 className="text-xl font-extrabold text-rose-950">
          Gagal Memuat Detail Laporan
        </h1>
        <p className="mt-2 text-sm text-rose-900/80">{errorMsg}</p>
        <div className="mt-5 flex justify-center gap-3">
          <button
            type="button"
            onClick={() => setRetryCount((c) => c + 1)}
            className="rounded-xl bg-pink-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-pink-700"
          >
            Coba Lagi
          </button>
          <Link
            href="/admin/laporan"
            className="rounded-xl border border-pink-200 bg-white px-4 py-2.5 text-sm font-semibold text-pink-950 hover:bg-pink-50"
          >
            Kembali ke Kelola Laporan
          </Link>
        </div>
      </div>
    );
  }

  if (notFound || !laporan) {
    return (
      <div className="mx-auto max-w-3xl rounded-3xl border border-pink-200 bg-white/95 p-8 text-center shadow-2xs">
        <h1 className="text-xl font-extrabold text-pink-950">
          Laporan Tidak Ditemukan
        </h1>
        <p className="mt-2 text-sm text-rose-950/75">
          Data laporan mungkin sudah dihapus atau ID tidak valid.
        </p>
        <div className="mt-5">
          <Link
            href="/admin/laporan"
            className="inline-block rounded-2xl bg-gradient-to-r from-pink-600 to-rose-600 px-5 py-2.5 text-sm font-semibold text-white hover:from-pink-700 hover:to-rose-700"
          >
            ← Kembali ke Daftar Kelola Laporan
          </Link>
        </div>
      </div>
    );
  }

  const badge = getStatusBadge(laporan.status);

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/admin/laporan"
          className="inline-flex items-center gap-1.5 text-sm font-bold text-pink-800 transition hover:text-pink-950 hover:underline"
        >
          ← Kembali ke Kelola Laporan
        </Link>

        <div className="flex items-center gap-2">
          <span className="rounded-xl border border-pink-200 bg-white px-3 py-1.5 font-mono text-xs font-bold text-pink-900">
            {laporan.kode_laporan}
          </span>
          <Link
            href={`/laporan/${encodeURIComponent(laporan.kode_laporan)}`}
            className="rounded-xl border border-pink-200 bg-pink-50 px-3 py-1.5 text-xs font-bold text-pink-900 transition hover:bg-pink-100"
          >
            Lihat Halaman Publik →
          </Link>
        </div>
      </div>

      <article className="space-y-5 rounded-3xl border border-pink-200/90 bg-white/95 p-6 shadow-sm sm:p-8">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-pink-100 pb-5">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-lg bg-pink-50 px-2.5 py-1 font-mono text-xs font-bold text-pink-800">
                {laporan.kode_laporan}
              </span>
              <span className="rounded-full border border-pink-200/80 bg-rose-50/70 px-3 py-0.5 text-xs font-semibold text-rose-900">
                {getKategoriNama(laporan.kategori)}
              </span>
              <span className="rounded-full bg-pink-100/80 px-3 py-0.5 text-xs font-bold text-pink-900">
                ♥ {laporan.jumlah_dukungan ?? 0} dukungan
              </span>
            </div>
            <h1 className="text-2xl font-extrabold tracking-tight text-pink-950">
              {laporan.judul}
            </h1>
          </div>

          <span
            className={`rounded-full border px-4 py-1.5 text-xs font-bold ${badge.className}`}
          >
            Status: {badge.label}
          </span>
        </div>

        <div className="space-y-1.5">
          <h2 className="text-xs font-bold uppercase tracking-wider text-rose-900/65">
            Deskripsi Kerusakan
          </h2>
          <p className="whitespace-pre-line rounded-2xl border border-pink-100 bg-[#fffafd] p-4 text-sm leading-relaxed text-pink-950/90">
            {laporan.deskripsi}
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 rounded-2xl border border-pink-100 bg-pink-50/40 p-4 text-xs sm:grid-cols-3 sm:text-sm">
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
              Tanggal Masuk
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
      </article>

      <form
        onSubmit={handleSave}
        className="space-y-5 rounded-3xl border border-pink-200/90 bg-white/95 p-6 shadow-sm sm:p-8"
      >
        <div>
          <span className="inline-block rounded-full bg-pink-100 px-3 py-1 text-xs font-bold text-pink-900">
            Tindak Lanjut Petugas
          </span>
          <h2 className="mt-2 text-xl font-extrabold text-pink-950">
            Perbarui Status &amp; Catatan Penanganan
          </h2>
          <p className="mt-1 text-xs text-rose-950/75">
            Perubahan akan langsung terlihat oleh pelapor saat melacak kode atau
            membuka halaman detail laporan.
          </p>
        </div>

        {saveMessage && (
          <div
            role={saveMessage.type === "error" ? "alert" : "status"}
            className={`rounded-2xl border px-4 py-3 text-sm font-semibold ${
              saveMessage.type === "success"
                ? "border-emerald-200 bg-emerald-50 text-emerald-900"
                : "border-rose-300 bg-rose-50 text-rose-900"
            }`}
          >
            {saveMessage.text}
          </div>
        )}

        <div className="space-y-1.5">
          <label
            htmlFor="status_penanganan"
            className="block text-sm font-bold text-pink-950"
          >
            Status Laporan
          </label>
          <select
            id="status_penanganan"
            value={statusForm}
            onChange={(e) => setStatusForm(e.target.value)}
            className="w-full rounded-2xl border border-pink-200 bg-[#fffafd] px-4 py-3 text-sm font-semibold text-pink-950 focus:border-pink-500 focus:bg-white focus:outline-none focus:ring-4 focus:ring-pink-100 sm:w-72"
          >
            <option value="baru">Baru (Menunggu Peninjauan)</option>
            <option value="diproses">Diproses (Sedang Ditangani)</option>
            <option value="selesai">Selesai (Perbaikan Rampung)</option>
          </select>
        </div>

        <div className="space-y-1.5">
          <label
            htmlFor="catatan_penanganan"
            className="block text-sm font-bold text-pink-950"
          >
            Catatan / Tanggapan Penanganan
          </label>
          <textarea
            id="catatan_penanganan"
            rows={4}
            value={catatanForm}
            onChange={(e) => setCatatanForm(e.target.value)}
            placeholder="Contoh: Teknisi sarpras sudah menjadwalkan penggantian lampu proyektor pada hari Kamis..."
            className="w-full rounded-2xl border border-pink-200 bg-[#fffafd] px-4 py-3 text-sm text-pink-950 placeholder:text-rose-900/40 focus:border-pink-500 focus:bg-white focus:outline-none focus:ring-4 focus:ring-pink-100"
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4 border-t border-pink-100 pt-5">
          <button
            type="button"
            onClick={handleDelete}
            disabled={deleting || saving}
            className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs font-bold text-rose-800 transition hover:bg-rose-100 disabled:cursor-not-allowed disabled:opacity-60 sm:text-sm"
          >
            {deleting ? "Menghapus..." : "Hapus Laporan"}
          </button>

          <div className="flex flex-wrap items-center gap-3">
            <Link
              href="/admin/laporan"
              className="rounded-2xl border border-pink-200 bg-white px-5 py-3 text-sm font-semibold text-pink-950 transition hover:bg-pink-50"
            >
              Batal
            </Link>
            <button
              type="submit"
              disabled={saving || deleting}
              className="rounded-2xl bg-gradient-to-r from-pink-600 to-rose-600 px-6 py-3 text-sm font-semibold text-white shadow-md shadow-pink-200/80 transition hover:from-pink-700 hover:to-rose-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {saving ? "Menyimpan..." : "Simpan Perubahan"}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}
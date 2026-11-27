"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { supabasePublic } from "@/lib/supabase";

type KategoriInfo = {
  id: string;
  nama: string;
  slug: string;
};

type LaporanAdminItem = {
  id: string;
  kode_laporan: string;
  judul: string;
  deskripsi: string;
  lokasi: string;
  kategori_id: string | null;
  status: "baru" | "diproses" | "selesai" | string;
  jumlah_dukungan: number | null;
  created_at: string;
  kategori?: KategoriInfo | KategoriInfo[] | null;
};

function getKategoriNama(kategori: LaporanAdminItem["kategori"]): string {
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

function formatTanggal(isoDate: string) {
  try {
    return new Intl.DateTimeFormat("id-ID", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    }).format(new Date(isoDate));
  } catch {
    return isoDate;
  }
}

export default function KelolaLaporanAdminPage() {
  const [laporanList, setLaporanList] = useState<LaporanAdminItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [feedbackMsg, setFeedbackMsg] = useState<string | null>(null);

  const [statusFilter, setStatusFilter] = useState<string>("semua");
  const [query, setQuery] = useState<string>("");
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  const loadLaporan = useCallback(async () => {
    setLoading(true);
    setErrorMsg(null);

    try {
      const { data, error } = await supabasePublic
        .from("laporan")
        .select(
          "id, kode_laporan, judul, deskripsi, lokasi, kategori_id, status, jumlah_dukungan, created_at, kategori:kategori_id(id, nama, slug)"
        )
        .order("created_at", { ascending: false });

      if (error) {
        setErrorMsg(error.message || "Gagal memuat daftar laporan.");
        setLoading(false);
        return;
      }

      setLaporanList((data ?? []) as LaporanAdminItem[]);
    } catch {
      setErrorMsg("Terjadi kesalahan jaringan saat memuat data laporan.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadLaporan();
  }, [loadLaporan]);

  async function handleQuickStatusChange(id: string, nextStatus: string) {
    setUpdatingId(id);
    setFeedbackMsg(null);

    try {
      const { error } = await supabasePublic
        .from("laporan")
        .update({ status: nextStatus })
        .eq("id", id);

      if (error) {
        setFeedbackMsg(
          error.message || "Gagal memperbarui status laporan."
        );
        setUpdatingId(null);
        return;
      }

      setLaporanList((prev) =>
        prev.map((item) =>
          item.id === id ? { ...item, status: nextStatus } : item
        )
      );
      setFeedbackMsg(`Status laporan berhasil diperbarui menjadi "${nextStatus}".`);
    } catch {
      setFeedbackMsg("Terjadi kesalahan jaringan saat memperbarui status.");
    } finally {
      setUpdatingId(null);
    }
  }

  const filteredLaporan = useMemo(() => {
    const q = query.trim().toLowerCase();
    return laporanList.filter((item) => {
      const matchStatus =
        statusFilter === "semua" || item.status.toLowerCase() === statusFilter;
      const matchQuery =
        !q ||
        item.kode_laporan.toLowerCase().includes(q) ||
        item.judul.toLowerCase().includes(q) ||
        item.lokasi.toLowerCase().includes(q) ||
        getKategoriNama(item.kategori).toLowerCase().includes(q);
      return matchStatus && matchQuery;
    });
  }, [laporanList, statusFilter, query]);

  const filterTabs = [
    { key: "semua", label: "Semua" },
    { key: "baru", label: "Baru" },
    { key: "diproses", label: "Diproses" },
    { key: "selesai", label: "Selesai" },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <section className="flex flex-col justify-between gap-4 rounded-3xl border border-pink-200/90 bg-gradient-to-br from-white via-pink-50/75 to-rose-100/65 p-6 shadow-2xs sm:flex-row sm:items-center sm:p-8">
        <div className="space-y-1.5">
          <div className="flex items-center gap-2">
            <Link
              href="/admin"
              className="text-xs font-bold text-pink-800 hover:underline"
            >
              ← Dashboard Admin
            </Link>
            <span className="text-xs text-rose-900/40">/</span>
            <span className="text-xs font-semibold text-rose-900/75">
              Kelola Laporan
            </span>
          </div>
          <h1 className="text-2xl font-extrabold tracking-tight text-pink-950 sm:text-3xl">
            Kelola Laporan Fasilitas
          </h1>
          <p className="text-sm text-rose-950/75">
            Ubah status penanganan laporan secara langsung atau buka detail untuk
            menulis catatan tindak lanjut.
          </p>
        </div>

        <Link
          href="/admin/kategori"
          className="inline-flex shrink-0 items-center justify-center rounded-2xl border border-pink-200 bg-white px-4 py-2.5 text-sm font-semibold text-pink-950 transition hover:bg-pink-50"
        >
          Kelola Kategori
        </Link>
      </section>

      {/* Filter & Pencarian */}
      <section className="space-y-4 rounded-2xl border border-pink-200/85 bg-white/95 p-5 shadow-2xs">
        <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
          <div className="flex flex-wrap gap-2">
            {filterTabs.map((tab) => {
              const active = statusFilter === tab.key;
              return (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setStatusFilter(tab.key)}
                  className={`rounded-xl px-4 py-2 text-xs font-bold transition sm:text-sm ${
                    active
                      ? "bg-gradient-to-r from-pink-600 to-rose-600 text-white shadow-2xs"
                      : "border border-pink-200 bg-pink-50/60 text-pink-950 hover:bg-pink-100"
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Cari kode, judul, lokasi, atau kategori..."
            aria-label="Cari laporan"
            className="w-full rounded-2xl border border-pink-200 bg-[#fffafd] px-4 py-2.5 text-sm text-pink-950 placeholder:text-rose-900/40 focus:border-pink-500 focus:bg-white focus:outline-none focus:ring-4 focus:ring-pink-100 md:w-80"
          />
        </div>

        <div className="flex items-center justify-between border-t border-pink-100 pt-3 text-xs text-rose-900/75">
          <span>
            Menampilkan{" "}
            <strong className="text-pink-950">{filteredLaporan.length}</strong>{" "}
            dari <strong className="text-pink-950">{laporanList.length}</strong>{" "}
            laporan
          </span>
          {(statusFilter !== "semua" || query.trim() !== "") && (
            <button
              type="button"
              onClick={() => {
                setStatusFilter("semua");
                setQuery("");
              }}
              className="font-bold text-pink-700 hover:underline"
            >
              Reset filter
            </button>
          )}
        </div>
      </section>

      {feedbackMsg && (
        <div
          role="status"
          className="rounded-2xl border border-pink-200 bg-pink-50/90 px-4 py-3 text-sm font-semibold text-pink-950"
        >
          {feedbackMsg}
        </div>
      )}

      {errorMsg && (
        <div
          role="alert"
          className="rounded-2xl border border-rose-300 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-900"
        >
          {errorMsg}
        </div>
      )}

      {/* Tabel / Daftar Laporan */}
      <section className="rounded-3xl border border-pink-200/85 bg-white/95 p-5 shadow-2xs sm:p-6">
        {loading ? (
          <div className="space-y-3">
            <div className="h-16 animate-pulse rounded-2xl bg-pink-50/80" />
            <div className="h-16 animate-pulse rounded-2xl bg-pink-50/80" />
            <div className="h-16 animate-pulse rounded-2xl bg-pink-50/80" />
          </div>
        ) : filteredLaporan.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-pink-300 bg-pink-50/40 p-10 text-center">
            <p className="text-base font-bold text-pink-950">
              Tidak ada laporan ditemukan
            </p>
            <p className="mt-1 text-xs text-rose-900/70">
              Coba ubah filter status atau kata kunci pencarian.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-pink-200/80 text-xs font-bold uppercase tracking-wider text-rose-900/65">
                  <th className="py-3 pr-4">Kode &amp; Tanggal</th>
                  <th className="py-3 pr-4">Kerusakan &amp; Lokasi</th>
                  <th className="py-3 pr-4">Kategori</th>
                  <th className="py-3 pr-4">Dukungan</th>
                  <th className="py-3 pr-4">Status</th>
                  <th className="py-3 text-right">Detail</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-pink-100">
                {filteredLaporan.map((item) => {
                  const badge = getStatusBadge(item.status);
                  const isBusy = updatingId === item.id;
                  return (
                    <tr
                      key={item.id}
                      className="transition hover:bg-pink-50/50"
                    >
                      <td className="py-4 pr-4 align-top">
                        <span className="inline-block rounded-lg bg-pink-50 px-2.5 py-1 font-mono text-xs font-bold text-pink-800">
                          {item.kode_laporan}
                        </span>
                        <p className="mt-1 text-xs text-rose-900/70">
                          {formatTanggal(item.created_at)}
                        </p>
                      </td>

                      <td className="py-4 pr-4 align-top">
                        <p className="font-bold text-pink-950">{item.judul}</p>
                        <p className="mt-0.5 text-xs text-rose-950/75">
                          Lokasi: <strong>{item.lokasi}</strong>
                        </p>
                      </td>

                      <td className="py-4 pr-4 align-top text-xs font-semibold text-pink-950">
                        {getKategoriNama(item.kategori)}
                      </td>

                      <td className="py-4 pr-4 align-top text-xs font-bold text-pink-900">
                        ♥ {item.jumlah_dukungan ?? 0}
                      </td>

                      <td className="py-4 pr-4 align-top">
                        <div className="flex flex-col gap-1.5">
                          <span
                            className={`inline-block w-fit rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${badge.className}`}
                          >
                            {badge.label}
                          </span>
                          <select
                            aria-label={`Ubah status ${item.kode_laporan}`}
                            value={item.status}
                            disabled={isBusy}
                            onChange={(e) =>
                              handleQuickStatusChange(item.id, e.target.value)
                            }
                            className="rounded-xl border border-pink-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-pink-950 focus:border-pink-500 focus:outline-none disabled:opacity-60"
                          >
                            <option value="baru">Baru</option>
                            <option value="diproses">Diproses</option>
                            <option value="selesai">Selesai</option>
                          </select>
                        </div>
                      </td>

                      <td className="py-4 text-right align-top">
                        <Link
                          href={`/admin/laporan/${encodeURIComponent(item.id)}`}
                          className="inline-block rounded-xl border border-pink-200 bg-pink-50 px-3.5 py-2 text-xs font-bold text-pink-900 transition hover:bg-pink-100"
                        >
                          Kelola Detail →
                        </Link>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
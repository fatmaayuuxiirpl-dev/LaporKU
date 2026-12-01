"use client";

import React, { Suspense, useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { supabasePublicPublic } from "@/lib/supabasePublic";

type LaporanDetail = {
  id: string;
  kode_laporan?: string;
  judul?: string;
  lokasi?: string;
  deskripsi?: string;
  status?: string;
  kategori?: string;
  tanggal_lapor?: string;
  catatan_admin?: string | null;
};

const STATUS_OPTIONS = ["Menunggu", "Diproses", "Selesai", "Ditolak"];

function KelolaDetailLaporanAdminContent() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const laporanId = params?.id ? decodeURIComponent(params.id) : "";

  const [laporan, setLaporan] = useState<LaporanDetail | null>(null);
  const [status, setStatus] = useState<string>("Menunggu");
  const [catatanAdmin, setCatatanAdmin] = useState<string>("");
  const [loading, setLoading] = useState<boolean>(true);
  const [saving, setSaving] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string>("");
  const [successMsg, setSuccessMsg] = useState<string>("");

  useEffect(() => {
    if (!laporanId) return;

    let isActive = true;

    async function fetchDetail() {
      setLoading(true);
      setErrorMsg("");

      const { data, error } = await supabasePublic
        .from("laporan")
        .select("*")
        .eq("id", laporanId)
        .single();

      if (!isActive) return;

      if (error || !data) {
        setErrorMsg(error?.message || "Data laporan tidak ditemukan.");
        setLaporan(null);
      } else {
        setLaporan(data);
        setStatus(data.status || "Menunggu");
        setCatatanAdmin(data.catatan_admin || "");
      }

      setLoading(false);
    }

    fetchDetail();

    return () => {
      isActive = false;
    };
  }, [laporanId]);

  async function handleUpdate(e: React.FormEvent) {
    e.preventDefault();
    if (!laporanId) return;

    setSaving(true);
    setErrorMsg("");
    setSuccessMsg("");

    const { error } = await supabasePublic
      .from("laporan")
      .update({
        status,
        catatan_admin: catatanAdmin,
      })
      .eq("id", laporanId);

    setSaving(false);

    if (error) {
      setErrorMsg(error.message || "Gagal memperbarui laporan.");
      return;
    }

    setSuccessMsg("Perubahan laporan berhasil disimpan.");
    setLaporan((prev) =>
      prev ? { ...prev, status, catatan_admin: catatanAdmin } : prev
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-rose-50 via-pink-50/60 to-white p-6 md:p-10">
      <div className="mx-auto max-w-3xl space-y-6">
        <div className="flex items-center justify-between gap-4">
          <button
            type="button"
            onClick={() => router.push("/admin")}
            className="rounded-xl border border-rose-200 bg-white px-4 py-2 text-sm font-medium text-rose-700 shadow-sm transition hover:bg-rose-50"
          >
            &larr; Kembali ke Dashboard Admin
          </button>

          {laporan?.kode_laporan && (
            <span className="rounded-full bg-rose-100 px-3.5 py-1 text-xs font-semibold text-rose-800">
              Kode: {laporan.kode_laporan}
            </span>
          )}
        </div>

        <div className="rounded-2xl border border-rose-100 bg-white p-6 shadow-sm md:p-8">
          <h1 className="text-2xl font-bold text-rose-950">
            Kelola Detail Laporan
          </h1>
          <p className="mt-1 text-sm text-rose-700/80">
            Perbarui status penanganan dan catatan petugas untuk laporan ini.
          </p>

          {loading ? (
            <div className="py-12 text-center text-sm text-rose-700">
              Memuat data laporan...
            </div>
          ) : errorMsg && !laporan ? (
            <div className="mt-6 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
              {errorMsg}
            </div>
          ) : (
            <div className="mt-6 space-y-6">
              <div className="grid gap-4 rounded-xl border border-rose-100 bg-rose-50/50 p-4 sm:grid-cols-2">
                <div>
                  <p className="text-xs font-medium uppercase tracking-wide text-rose-500">
                    Judul Laporan
                  </p>
                  <p className="mt-1 font-semibold text-rose-950">
                    {laporan?.judul || "-"}
                  </p>
                </div>

                <div>
                  <p className="text-xs font-medium uppercase tracking-wide text-rose-500">
                    Kategori &amp; Lokasi
                  </p>
                  <p className="mt-1 font-medium text-rose-900">
                    {laporan?.kategori || "-"} &bull; {laporan?.lokasi || "-"}
                  </p>
                </div>

                <div className="sm:col-span-2">
                  <p className="text-xs font-medium uppercase tracking-wide text-rose-500">
                    Deskripsi
                  </p>
                  <p className="mt-1 whitespace-pre-line text-sm text-rose-900/90">
                    {laporan?.deskripsi || "-"}
                  </p>
                </div>
              </div>

              <form onSubmit={handleUpdate} className="space-y-4">
                <div>
                  <label
                    htmlFor="status-laporan"
                    className="block text-sm font-semibold text-rose-900"
                  >
                    Status Laporan
                  </label>
                  <select
                    id="status-laporan"
                    value={status}
                    onChange={(e) => setStatus(e.target.value)}
                    className="mt-1.5 w-full rounded-xl border border-rose-200 bg-white px-3.5 py-2.5 text-sm text-rose-950 focus:border-rose-400 focus:outline-none"
                  >
                    {STATUS_OPTIONS.map((opt) => (
                      <option key={opt} value={opt}>
                        {opt}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="catatan-admin"
                    className="block text-sm font-semibold text-rose-900"
                  >
                    Catatan Admin
                  </label>
                  <textarea
                    id="catatan-admin"
                    rows={4}
                    value={catatanAdmin}
                    onChange={(e) => setCatatanAdmin(e.target.value)}
                    placeholder="Tambahkan tindak lanjut atau keterangan perbaikan..."
                    className="mt-1.5 w-full rounded-xl border border-rose-200 bg-white px-3.5 py-2.5 text-sm text-rose-950 focus:border-rose-400 focus:outline-none"
                  />
                </div>

                {errorMsg && (
                  <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">
                    {errorMsg}
                  </div>
                )}

                {successMsg && (
                  <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-700">
                    {successMsg}
                  </div>
                )}

                <div className="flex justify-end">
                  <button
                    type="submit"
                    disabled={saving}
                    className="rounded-xl bg-rose-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-rose-700 disabled:opacity-60"
                  >
                    {saving ? "Menyimpan..." : "Simpan Perubahan"}
                  </button>
                </div>
              </form>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default function KelolaDetailLaporanAdminPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center bg-rose-50 p-6 text-sm text-rose-700">
          Memuat halaman detail laporan...
        </div>
      }
    >
      <KelolaDetailLaporanAdminContent />
    </Suspense>
  );
}
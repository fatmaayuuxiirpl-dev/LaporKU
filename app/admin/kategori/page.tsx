"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { supabasePublic } from "@/lib/supabase";

type KategoriRow = {
  id: string;
  nama: string;
  slug: string;
  created_at?: string;
};

function toSlug(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
}

export default function KelolaKategoriAdminPage() {
  const [kategoriList, setKategoriList] = useState<KategoriRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [nama, setNama] = useState("");
  const [slug, setSlug] = useState("");
  const [slugManual, setSlugManual] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  useEffect(() => {
    let active = true;

    async function runLoadKategori() {
      setLoading(true);
      setErrorMsg(null);

      try {
        const { data, error } = await supabasePublic
          .from("kategori")
          .select("*")
          .order("nama", { ascending: true });

        if (!active) return;

        if (error) {
          setErrorMsg(error.message || "Gagal memuat daftar kategori.");
          setLoading(false);
          return;
        }

        setKategoriList((data ?? []) as KategoriRow[]);
      } catch {
        if (!active) return;
        setErrorMsg("Terjadi kesalahan jaringan saat memuat kategori.");
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    void runLoadKategori();
    return () => {
      active = false;
    };
  }, []);

  function handleNamaChange(value: string) {
    setNama(value);
    if (!slugManual) {
      setSlug(toSlug(value));
    }
  }

  function handleSlugChange(value: string) {
    setSlugManual(true);
    setSlug(toSlug(value));
  }

  async function handleAddKategori(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (submitting) return;

    setFeedback(null);
    const trimmedNama = nama.trim();
    const finalSlug = toSlug(slug || trimmedNama);

    if (trimmedNama.length < 2) {
      setFeedback({
        type: "error",
        text: "Nama kategori minimal 2 karakter.",
      });
      return;
    }

    if (!finalSlug) {
      setFeedback({
        type: "error",
        text: "Slug kategori tidak valid. Gunakan huruf atau angka.",
      });
      return;
    }

    setSubmitting(true);

    try {
      const { data, error } = await supabasePublic
        .from("kategori")
        .insert({
          nama: trimmedNama,
          slug: finalSlug,
        })
        .select("*")
        .single();

      if (error) {
        setFeedback({
          type: "error",
          text:
            error.code === "23505"
              ? "Kategori atau slug tersebut sudah terdaftar."
              : error.message || "Gagal menambahkan kategori.",
        });
        setSubmitting(false);
        return;
      }

      const created = data as KategoriRow;
      setKategoriList((prev) =>
        [...prev, created].sort((a, b) => a.nama.localeCompare(b.nama, "id"))
      );
      setNama("");
      setSlug("");
      setSlugManual(false);
      setFeedback({
        type: "success",
        text: `Kategori "${created.nama}" berhasil ditambahkan.`,
      });
    } catch {
      setFeedback({
        type: "error",
        text: "Terjadi kesalahan jaringan saat menyimpan kategori.",
      });
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDeleteKategori(item: KategoriRow) {
    if (deletingId) return;

    const yakin = window.confirm(
      `Hapus kategori "${item.nama}"? Pastikan tidak ada laporan aktif yang bergantung pada kategori ini.`
    );
    if (!yakin) return;

    setDeletingId(item.id);
    setFeedback(null);

    try {
      const { error } = await supabasePublic
        .from("kategori")
        .delete()
        .eq("id", item.id);

      if (error) {
        setFeedback({
          type: "error",
          text:
            error.code === "23503"
              ? "Kategori tidak dapat dihapus karena masih dipakai oleh data laporan."
              : error.message || "Gagal menghapus kategori.",
        });
        setDeletingId(null);
        return;
      }

      setKategoriList((prev) => prev.filter((row) => row.id !== item.id));
      setFeedback({
        type: "success",
        text: `Kategori "${item.nama}" telah dihapus.`,
      });
    } catch {
      setFeedback({
        type: "error",
        text: "Terjadi kesalahan jaringan saat menghapus kategori.",
      });
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <div className="space-y-8">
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
              Kategori Fasilitas
            </span>
          </div>
          <h1 className="text-2xl font-extrabold tracking-tight text-pink-950 sm:text-3xl">
            Kelola Kategori Fasilitas
          </h1>
          <p className="text-sm text-rose-950/75">
            Atur kategori kerusakan yang muncul pada formulir pelaporan dan
            filter daftar laporan.
          </p>
        </div>

        <Link
          href="/admin/laporan"
          className="inline-flex shrink-0 items-center justify-center rounded-2xl border border-pink-200 bg-white px-4 py-2.5 text-sm font-semibold text-pink-950 transition hover:bg-pink-50"
        >
          Kelola Laporan →
        </Link>
      </section>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        {/* Form Tambah Kategori */}
        <section className="lg:col-span-5">
          <form
            onSubmit={handleAddKategori}
            className="space-y-5 rounded-3xl border border-pink-200/90 bg-white/95 p-6 shadow-sm"
          >
            <div>
              <span className="inline-block rounded-full bg-pink-100 px-3 py-1 text-xs font-bold text-pink-900">
                Tambah Master Data
              </span>
              <h2 className="mt-2 text-lg font-extrabold text-pink-950">
                Kategori Baru
              </h2>
              <p className="mt-1 text-xs text-rose-950/75">
                Slug akan dibuat otomatis dari nama kategori dan bisa
                disesuaikan bila perlu.
              </p>
            </div>

            {feedback && (
              <div
                role={feedback.type === "error" ? "alert" : "status"}
                className={`rounded-2xl border px-4 py-3 text-xs font-semibold sm:text-sm ${
                  feedback.type === "success"
                    ? "border-emerald-200 bg-emerald-50 text-emerald-900"
                    : "border-rose-300 bg-rose-50 text-rose-900"
                }`}
              >
                {feedback.text}
              </div>
            )}

            <div className="space-y-1.5">
              <label
                htmlFor="nama_kategori"
                className="block text-sm font-bold text-pink-950"
              >
                Nama Kategori <span className="text-rose-600">*</span>
              </label>
              <input
                id="nama_kategori"
                name="nama_kategori"
                type="text"
                required
                value={nama}
                onChange={(e) => handleNamaChange(e.target.value)}
                placeholder="Contoh: Perpustakaan & Literasi"
                className="w-full rounded-2xl border border-pink-200 bg-[#fffafd] px-4 py-3 text-sm text-pink-950 placeholder:text-rose-900/40 focus:border-pink-500 focus:bg-white focus:outline-none focus:ring-4 focus:ring-pink-100"
              />
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label
                  htmlFor="slug_kategori"
                  className="block text-sm font-bold text-pink-950"
                >
                  Slug URL <span className="text-rose-600">*</span>
                </label>
                {slugManual && (
                  <button
                    type="button"
                    onClick={() => {
                      setSlugManual(false);
                      setSlug(toSlug(nama));
                    }}
                    className="text-xs font-semibold text-pink-700 hover:underline"
                  >
                    Auto-generate
                  </button>
                )}
              </div>
              <input
                id="slug_kategori"
                name="slug_kategori"
                type="text"
                required
                value={slug}
                onChange={(e) => handleSlugChange(e.target.value)}
                placeholder="perpustakaan-literasi"
                className="w-full rounded-2xl border border-pink-200 bg-[#fffafd] px-4 py-3 font-mono text-sm text-pink-950 placeholder:font-sans placeholder:text-rose-900/40 focus:border-pink-500 focus:bg-white focus:outline-none focus:ring-4 focus:ring-pink-100"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full rounded-2xl bg-gradient-to-r from-pink-600 to-rose-600 px-5 py-3 text-sm font-semibold text-white shadow-md shadow-pink-200/80 transition hover:from-pink-700 hover:to-rose-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {submitting ? "Menyimpan..." : "+ Tambah Kategori"}
            </button>
          </form>
        </section>

        {/* Daftar Kategori Aktif */}
        <section className="space-y-4 rounded-3xl border border-pink-200/85 bg-white/95 p-6 shadow-2xs lg:col-span-7">
          <div className="flex items-center justify-between gap-2 border-b border-pink-100 pb-4">
            <div>
              <h2 className="text-lg font-extrabold text-pink-950">
                Daftar Kategori Terdaftar
              </h2>
              <p className="text-xs text-rose-900/70">
                Total {kategoriList.length} kategori tersedia untuk aduan warga
                sekolah
              </p>
            </div>
          </div>

          {errorMsg && (
            <div
              role="alert"
              className="rounded-2xl border border-rose-300 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-900"
            >
              {errorMsg}
            </div>
          )}

          {loading ? (
            <div className="space-y-3">
              <div className="h-14 animate-pulse rounded-2xl bg-pink-50/80" />
              <div className="h-14 animate-pulse rounded-2xl bg-pink-50/80" />
              <div className="h-14 animate-pulse rounded-2xl bg-pink-50/80" />
            </div>
          ) : kategoriList.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-pink-300 bg-pink-50/40 p-8 text-center">
              <p className="text-sm font-bold text-pink-950">
                Belum ada kategori fasilitas
              </p>
              <p className="mt-1 text-xs text-rose-900/70">
                Tambahkan kategori pertama melalui formulir di samping.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-pink-100">
              {kategoriList.map((item) => (
                <div
                  key={item.id}
                  className="flex flex-wrap items-center justify-between gap-3 py-3.5 transition hover:bg-pink-50/40"
                >
                  <div>
                    <p className="text-sm font-bold text-pink-950">
                      {item.nama}
                    </p>
                    <p className="font-mono text-xs text-rose-900/70">
                      /{item.slug}
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    <Link
                      href={`/laporan?kategori=${encodeURIComponent(item.slug)}`}
                      className="rounded-xl border border-pink-200 bg-pink-50 px-3 py-1.5 text-xs font-bold text-pink-900 transition hover:bg-pink-100"
                    >
                      Lihat Laporan
                    </Link>
                    <button
                      type="button"
                      disabled={deletingId === item.id}
                      onClick={() => handleDeleteKategori(item)}
                      className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-bold text-rose-800 transition hover:bg-rose-100 disabled:opacity-60"
                    >
                      {deletingId === item.id ? "Menghapus..." : "Hapus"}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
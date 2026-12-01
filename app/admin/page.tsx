"use client";

import { FormEvent, useEffect, useState } from "react";
import Link from "next/link";
import { supabasePublic } from "@/lib/supabase";
import { loginAdminAction } from "../login/actions";

type RawLaporanRow = Record<string, unknown> & {
  id: string | number;
  kode?: string | null;
  kode_laporan?: string | null;
  judul?: string | null;
  deskripsi?: string | null;
  lokasi?: string | null;
  status?: string | null;
  created_at?: string | null;
};

type LaporanAdminItem = {
  id: string;
  kode: string;
  judul: string;
  deskripsi: string;
  lokasi: string;
  status: "baru" | "diproses" | "selesai";
  createdAt: string;
};

const ADMIN_EMAIL =
  process.env.NEXT_PUBLIC_ADMIN_EMAIL || "admin@laporku.sch.id";

function normalisasiStatus(raw: unknown): "baru" | "diproses" | "selesai" {
  const val = String(raw ?? "").toLowerCase();
  if (val === "diproses") return "diproses";
  if (val === "selesai") return "selesai";
  return "baru";
}

function labelStatus(status: "baru" | "diproses" | "selesai") {
  if (status === "diproses") return "Diproses";
  if (status === "selesai") return "Selesai";
  return "Baru";
}

function badgeStatus(status: "baru" | "diproses" | "selesai") {
  if (status === "selesai") {
    return "border-pink-300 bg-pink-100 text-rose-950";
  }
  if (status === "diproses") {
    return "border-pink-600 bg-pink-600 text-white";
  }
  return "border-pink-300 bg-pink-50 text-pink-800";
}

export default function AdminPage() {
  const [checkingSession, setCheckingSession] = useState(true);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [userLabel, setUserLabel] = useState("");

  // State Form Login
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  // State Data Panel Admin
  const [laporanList, setLaporanList] = useState<LaporanAdminItem[]>([]);
  const [loadingLaporan, setLoadingLaporan] = useState(false);
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [infoMsg, setInfoMsg] = useState("");

  async function ambilDataLaporan() {
    setLoadingLaporan(true);
    try {
      const { data, error } = await supabasePublic.from("laporan").select("*");
      if (error) {
        setInfoMsg(`Gagal memuat laporan: ${error.message}`);
      }
      const rows = Array.isArray(data) ? (data as RawLaporanRow[]) : [];

      const mapped: LaporanAdminItem[] = rows.map((row, idx) => ({
        id: String(row.id ?? idx),
        kode: String(
          row.kode ??
            row.kode_laporan ??
            `LP-${String(row.id ?? idx + 1).padStart(4, "0")}`
        ),
        judul:
          typeof row.judul === "string" && row.judul.trim()
            ? row.judul
            : "Laporan Kerusakan Fasilitas",
        deskripsi: typeof row.deskripsi === "string" ? row.deskripsi : "",
        lokasi:
          typeof row.lokasi === "string" && row.lokasi.trim()
            ? row.lokasi
            : "Lingkungan Sekolah",
        status: normalisasiStatus(row.status),
        createdAt: typeof row.created_at === "string" ? row.created_at : "",
      }));

      setLaporanList(mapped);
    } finally {
      setLoadingLaporan(false);
    }
  }

  useEffect(() => {
    let active = true;

    async function cekSesi() {
      try {
        if (supabasePublic?.auth?.getSession) {
          const { data } = await supabasePublic.auth.getSession();
          if (!active) return;
          if (data?.session?.user) {
            setIsAuthenticated(true);
            setUserLabel(data.session.user.email || "Petugas Sarpras");
            await ambilDataLaporan();
            return;
          }
        }

        if (
          typeof window !== "undefined" &&
          window.sessionStorage.getItem("laporku_admin_logged_in") === "true"
        ) {
          if (!active) return;
          setIsAuthenticated(true);
          setUserLabel(
            window.sessionStorage.getItem("laporku_admin_user") || "admin"
          );
          await ambilDataLaporan();
        }
      } finally {
        if (active) setCheckingSession(false);
      }
    }

    void cekSesi();
    return () => {
      active = false;
    };
  }, []);

  async function handleLogin(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setErrorMsg("");
    setInfoMsg("");

    const cleanId = identifier.trim();
    if (!cleanId || !password) {
      setErrorMsg("Silakan isi email/username dan password terlebih dahulu.");
      return;
    }

    setSubmitting(true);
    try {
      if (cleanId.includes("@") && supabasePublic?.auth?.signInWithPassword) {
        const { data, error } = await supabasePublic.auth.signInWithPassword({
          email: cleanId,
          password,
        });

        if (!error && data?.user) {
          setIsAuthenticated(true);
          setUserLabel(data.user.email || cleanId);
          if (typeof window !== "undefined") {
            window.sessionStorage.setItem("laporku_admin_logged_in", "true");
            window.sessionStorage.setItem(
              "laporku_admin_user",
              data.user.email || cleanId
            );
          }
          await ambilDataLaporan();
          return;
        }
      }

      const res = await loginAdminAction(cleanId, password);
      if (res.ok) {
        const label = res.user || cleanId;
        setIsAuthenticated(true);
        setUserLabel(label);
        if (typeof window !== "undefined") {
          window.sessionStorage.setItem("laporku_admin_logged_in", "true");
          window.sessionStorage.setItem("laporku_admin_user", label);
        }
        await ambilDataLaporan();
        return;
      }

      setErrorMsg(
        res.message ||
          "Email/username atau password salah. Silakan periksa kembali."
      );
    } finally {
      setSubmitting(false);
    }
  }

  async function handleLogout() {
    try {
      if (supabasePublic?.auth?.signOut) {
        await supabasePublic.auth.signOut();
      }
    } catch {
      // Abaikan jika menggunakan sesi lokal
    }

    if (typeof window !== "undefined") {
      window.sessionStorage.removeItem("laporku_admin_logged_in");
      window.sessionStorage.removeItem("laporku_admin_user");
    }

    setIsAuthenticated(false);
    setPassword("");
    setErrorMsg("");
    setInfoMsg("");
  }

  async function handleGantiStatus(
    id: string,
    nextStatus: "baru" | "diproses" | "selesai"
  ) {
    setUpdatingId(id);
    setInfoMsg("");

    const prev = laporanList;
    setLaporanList((curr) =>
      curr.map((item) =>
        item.id === id ? { ...item, status: nextStatus } : item
      )
    );

    const { error } = await supabasePublic
      .from("laporan")
      .update({ status: nextStatus })
      .eq("id", id);

    setUpdatingId(null);

    if (error) {
      setLaporanList(prev);
      setInfoMsg(`Gagal memperbarui status laporan: ${error.message}`);
      return;
    }

    setInfoMsg(`Status laporan diperbarui menjadi "${labelStatus(nextStatus)}".`);
  }

  async function handleHapus(id: string, kode: string) {
    setUpdatingId(id);
    setInfoMsg("");

    const prev = laporanList;
    setLaporanList((curr) => curr.filter((item) => item.id !== id));

    const { error } = await supabasePublic.from("laporan").delete().eq("id", id);

    setUpdatingId(null);

    if (error) {
      setLaporanList(prev);
      setInfoMsg(`Gagal menghapus laporan ${kode}: ${error.message}`);
      return;
    }

    setInfoMsg(`Laporan ${kode} berhasil dihapus.`);
  }

  if (checkingSession) {
    return (
      <div className="mx-auto max-w-md rounded-3xl border border-pink-200 bg-white p-8 text-center text-sm font-semibold text-rose-950/75 shadow-xs">
        Memeriksa sesi petugas...
      </div>
    );
  }

  // Halaman Login (Email/Username + Password)
  if (!isAuthenticated) {
    return (
      <div className="mx-auto max-w-md py-4 sm:py-8 text-rose-950">
        <div className="overflow-hidden rounded-3xl border border-pink-300 bg-white shadow-sm">
          <div className="border-b border-pink-200 bg-gradient-to-br from-pink-200 via-pink-100 to-rose-200/85 p-6">
            <span className="inline-flex items-center gap-2 rounded-full border border-pink-300 bg-pink-50 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-pink-700">
              <span className="h-2 w-2 rounded-full bg-pink-600" />
              Login Panel Admin
            </span>
            <h1 className="mt-3 text-2xl font-bold tracking-tight text-rose-950">
              Masuk Petugas LaporKu
            </h1>
            <p className="mt-1 text-xs leading-relaxed text-rose-950/75 sm:text-sm">
              Masukkan email atau username beserta password untuk membuka
              panel pengelolaan laporan.
            </p>
          </div>

          <form
            onSubmit={(e) => void handleLogin(e)}
            className="space-y-4 p-6"
          >
            <div>
              <label
                htmlFor="admin-user"
                className="block text-xs font-bold uppercase tracking-wider text-rose-950"
              >
                Email atau Username
              </label>
              <input
                id="admin-user"
                type="text"
                autoComplete="username"
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                placeholder={`admin atau ${ADMIN_EMAIL}`}
                className="mt-1.5 w-full rounded-xl border border-pink-200 bg-pink-50/40 px-3.5 py-2.5 text-sm text-rose-950 placeholder:text-rose-900/45 focus:border-pink-400 focus:bg-white focus:outline-hidden"
              />
            </div>

            <div>
              <label
                htmlFor="admin-pass"
                className="block text-xs font-bold uppercase tracking-wider text-rose-950"
              >
                Password
              </label>
              <div className="relative mt-1.5">
                <input
                  id="admin-pass"
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Masukkan password"
                  className="w-full rounded-xl border border-pink-200 bg-pink-50/40 py-2.5 pr-20 pl-3.5 text-sm text-rose-950 placeholder:text-rose-900/45 focus:border-pink-400 focus:bg-white focus:outline-hidden"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded-lg border border-pink-200 bg-pink-50 px-2.5 py-1 text-[11px] font-bold text-pink-700 hover:bg-pink-100"
                >
                  {showPassword ? "Sembunyi" : "Lihat"}
                </button>
              </div>
            </div>

            {errorMsg && (
              <div className="rounded-xl border border-rose-300 bg-rose-50 px-3.5 py-2.5 text-xs font-semibold text-rose-800">
                {errorMsg}
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full rounded-xl bg-gradient-to-r from-pink-600 to-rose-600 px-4 py-2.5 text-sm font-bold text-white shadow-xs transition hover:from-pink-700 hover:to-rose-700 disabled:opacity-60"
            >
              {submitting ? "Memeriksa..." : "Masuk ke Panel Admin"}
            </button>

            <div className="rounded-2xl border border-pink-200 bg-pink-50/75 p-3.5 text-xs text-rose-950/75">
              <p className="font-bold text-rose-950">Akun Petugas:</p>
              <p className="mt-0.5 font-mono text-[11px] text-rose-900">
                Username: <span className="font-bold">admin</span> • Password
                dari <span className="font-bold">ADMIN_PASSWORD</span>
              </p>
            </div>

            <div className="flex items-center justify-between border-t border-pink-100 pt-3 text-xs">
              <Link
                href="/"
                className="font-semibold text-rose-900/75 hover:text-pink-700 hover:underline"
              >
                ← Kembali ke Beranda
              </Link>
              <Link
                href="/laporan"
                className="font-semibold text-pink-700 hover:underline"
              >
                Daftar Laporan →
              </Link>
            </div>
          </form>
        </div>
      </div>
    );
  }

  // Panel Admin Setelah Berhasil Login
  const totalBaru = laporanList.filter((l) => l.status === "baru").length;
  const totalDiproses = laporanList.filter(
    (l) => l.status === "diproses"
  ).length;
  const totalSelesai = laporanList.filter(
    (l) => l.status === "selesai"
  ).length;

  return (
    <div className="space-y-6 text-rose-950">
      <section className="rounded-3xl border border-pink-300 bg-gradient-to-br from-pink-200/90 via-pink-100 to-rose-200/85 p-6 shadow-xs sm:p-8">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <p className="text-xs font-bold uppercase tracking-widest text-pink-700">
              Masuk sebagai {userLabel}
            </p>
            <h1 className="mt-1 text-2xl font-bold tracking-tight text-rose-950 sm:text-3xl">
              Panel Pengelolaan Laporan LaporKu
            </h1>
            <p className="mt-1 text-sm text-rose-950/75">
              Perbarui status tindak lanjut laporan fasilitas sekolah.
            </p>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <Link
              href="/admin/kategori"
              className="rounded-xl border border-pink-300 bg-white/90 px-3.5 py-2 text-xs font-bold text-rose-950 transition hover:bg-white sm:text-sm"
            >
              Kelola Kategori
            </Link>
            <button
              type="button"
              onClick={() => void handleLogout()}
              className="rounded-xl bg-pink-600 px-3.5 py-2 text-xs font-bold text-white shadow-xs transition hover:bg-pink-700 sm:text-sm"
            >
              Keluar
            </button>
          </div>
        </div>

        <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="rounded-2xl border border-pink-200 bg-white/90 p-4">
            <p className="text-xs font-semibold text-pink-900/75">
              Total Laporan
            </p>
            <p className="mt-1 text-2xl font-bold text-rose-950 tabular-nums">
              {laporanList.length}
            </p>
          </div>
          <div className="rounded-2xl border border-pink-200 bg-white/90 p-4">
            <p className="text-xs font-semibold text-pink-900/75">Baru</p>
            <p className="mt-1 text-2xl font-bold text-rose-950 tabular-nums">
              {totalBaru}
            </p>
          </div>
          <div className="rounded-2xl border border-pink-200 bg-white/90 p-4">
            <p className="text-xs font-semibold text-pink-900/75">Diproses</p>
            <p className="mt-1 text-2xl font-bold text-rose-950 tabular-nums">
              {totalDiproses}
            </p>
          </div>
          <div className="rounded-2xl border border-pink-200 bg-white/90 p-4">
            <p className="text-xs font-semibold text-pink-900/75">Selesai</p>
            <p className="mt-1 text-2xl font-bold text-rose-950 tabular-nums">
              {totalSelesai}
            </p>
          </div>
        </div>
      </section>

      {infoMsg && (
        <div className="rounded-2xl border border-pink-300 bg-pink-50 px-4 py-3 text-xs font-bold text-pink-900">
          {infoMsg}
        </div>
      )}

      {loadingLaporan ? (
        <div className="rounded-2xl border border-pink-200 bg-white p-8 text-center text-sm text-rose-950/70">
          Memuat data laporan...
        </div>
      ) : laporanList.length === 0 ? (
        <div className="rounded-2xl border border-pink-200 bg-white p-8 text-center text-sm text-rose-950/70">
          Belum ada laporan yang tercatat.
        </div>
      ) : (
        <section className="space-y-3">
          {laporanList.map((item) => (
            <article
              key={item.id}
              className="flex flex-col justify-between gap-4 rounded-2xl border border-pink-200 bg-white p-5 shadow-xs lg:flex-row lg:items-center"
            >
              <div className="min-w-0 flex-1 space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-lg border border-pink-200 bg-pink-50 px-2.5 py-0.5 font-mono text-xs font-bold text-pink-800">
                    {item.kode}
                  </span>
                  <span
                    className={`rounded-lg border px-2.5 py-0.5 text-xs font-bold ${badgeStatus(
                      item.status
                    )}`}
                  >
                    {labelStatus(item.status)}
                  </span>
                  <span className="text-xs font-semibold text-pink-700">
                    {item.lokasi}
                  </span>
                </div>

                <h2 className="text-base font-bold text-rose-950">
                  {item.judul}
                </h2>
                {item.deskripsi && (
                  <p className="text-xs text-rose-950/70">{item.deskripsi}</p>
                )}
              </div>

              <div className="flex shrink-0 items-center gap-2">
                <select
                  value={item.status}
                  disabled={updatingId === item.id}
                  onChange={(e) =>
                    void handleGantiStatus(
                      item.id,
                      e.target.value as "baru" | "diproses" | "selesai"
                    )
                  }
                  aria-label={`Status laporan ${item.kode}`}
                  className="rounded-xl border border-pink-300 bg-pink-50/70 px-3 py-2 text-xs font-bold text-rose-950 focus:border-pink-500 focus:bg-white focus:outline-hidden"
                >
                  <option value="baru">Baru</option>
                  <option value="diproses">Diproses</option>
                  <option value="selesai">Selesai</option>
                </select>

                <button
                  type="button"
                  disabled={updatingId === item.id}
                  onClick={() => void handleHapus(item.id, item.kode)}
                  className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-bold text-rose-700 transition hover:bg-rose-100 disabled:opacity-60"
                >
                  Hapus
                </button>
              </div>
            </article>
          ))}
        </section>
      )}
    </div>
  );
}
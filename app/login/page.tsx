"use client";

import { Suspense, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";

function LoginFormContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const redirectTo = searchParams.get("redirect") || "/admin";

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setErrorMsg(null);

    const trimmedEmail = email.trim();
    if (!trimmedEmail || !password) {
      setErrorMsg("Email dan kata sandi wajib diisi.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: trimmedEmail,
          password,
        }),
      });

      const data = await res.json().catch(() => ({}));

      if (!res.ok) {
        setErrorMsg(
          data?.message ||
            data?.error ||
            "Login gagal. Periksa kembali email dan kata sandi admin."
        );
        setSubmitting(false);
        return;
      }

      router.push(redirectTo);
      router.refresh();
    } catch {
      setErrorMsg("Terjadi kesalahan jaringan saat mencoba masuk.");
      setSubmitting(false);
    }
  }

  return (
    <div className="mx-auto max-w-md space-y-6">
      <section className="rounded-3xl border border-pink-200/90 bg-gradient-to-br from-white via-pink-50/70 to-rose-100/60 p-6 shadow-sm sm:p-8">
        <div className="mb-5 flex items-center gap-3">
          <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-pink-600 to-rose-600 text-sm font-extrabold text-white shadow-sm shadow-pink-200">
            LK
          </span>
          <div>
            <span className="inline-block rounded-full border border-pink-200 bg-white px-2.5 py-0.5 text-[11px] font-semibold text-pink-800">
              Akses Petugas Sarpras
            </span>
            <h1 className="mt-1 text-2xl font-extrabold tracking-tight text-pink-950">
              Login Admin
            </h1>
          </div>
        </div>

        <p className="text-sm leading-relaxed text-rose-950/75">
          Masuk untuk mengelola laporan fasilitas sekolah, memperbarui status
          penanganan, dan mengatur kategori.
        </p>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          {errorMsg && (
            <div
              role="alert"
              className="rounded-2xl border border-rose-300 bg-rose-50 px-4 py-3 text-xs font-semibold text-rose-900 sm:text-sm"
            >
              {errorMsg}
            </div>
          )}

          <div className="space-y-1.5">
            <label
              htmlFor="email"
              className="block text-xs font-bold uppercase tracking-wider text-pink-950"
            >
              Email Admin
            </label>
            <input
              id="email"
              name="email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="admin@sekolah.sch.id"
              className="w-full rounded-2xl border border-pink-200 bg-white px-4 py-3 text-sm text-pink-950 placeholder:text-rose-900/40 focus:border-pink-500 focus:outline-none focus:ring-4 focus:ring-pink-100"
            />
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="password"
              className="block text-xs font-bold uppercase tracking-wider text-pink-950"
            >
              Kata Sandi
            </label>
            <input
              id="password"
              name="password"
              type="password"
              required
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full rounded-2xl border border-pink-200 bg-white px-4 py-3 text-sm text-pink-950 placeholder:text-rose-900/40 focus:border-pink-500 focus:outline-none focus:ring-4 focus:ring-pink-100"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="mt-2 w-full rounded-2xl bg-gradient-to-r from-pink-600 to-rose-600 px-5 py-3 text-sm font-semibold text-white shadow-md shadow-pink-200/80 transition hover:from-pink-700 hover:to-rose-700 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {submitting ? "Memverifikasi..." : "Masuk ke Panel Admin"}
          </button>
        </form>

        <div className="mt-6 flex items-center justify-between border-t border-pink-200/70 pt-4 text-xs">
          <Link
            href="/"
            className="font-semibold text-pink-800 hover:text-pink-950 hover:underline"
          >
            ← Kembali ke Beranda
          </Link>
          <Link
            href="/laporan"
            className="font-semibold text-rose-800 hover:underline"
          >
            Lihat Laporan Publik
          </Link>
        </div>
      </section>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-md">
          <div className="h-96 animate-pulse rounded-3xl border border-pink-200/80 bg-white/90 p-8" />
        </div>
      }
    >
      <LoginFormContent />
    </Suspense>
  );
}
"use client";

import { FormEvent, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { supabasePublic } from "@/lib/supabase";

const ADMIN_EMAIL =
  process.env.NEXT_PUBLIC_ADMIN_EMAIL || "admin@laporku.sch.id";
const ADMIN_PASSWORD =
  process.env.NEXT_PUBLIC_ADMIN_PASSWORD || "AdminLaporKu123";

export default function LoginPage() {
  const router = useRouter();

  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  useEffect(() => {
    let active = true;

    async function cekSudahLogin() {
      try {
        if (supabasePublic?.auth?.getSession) {
          const { data } = await supabasePublic.auth.getSession();
          if (active && data?.session?.user) {
            router.replace("/admin");
            return;
          }
        }
        if (
          typeof window !== "undefined" &&
          window.sessionStorage.getItem("laporku_admin_auth") === "1"
        ) {
          router.replace("/admin");
        }
      } catch {
        // Biarkan form login tampil
      }
    }

    void cekSudahLogin();
    return () => {
      active = false;
    };
  }, [router]);

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setErrorMsg("");

    const cleanId = identifier.trim();
    if (!cleanId || !password) {
      setErrorMsg("Silakan masukkan email/username dan password terlebih dahulu.");
      return;
    }

    setSubmitting(true);
    try {
      // Coba login melalui Supabase Auth jika input berbentuk email
      if (cleanId.includes("@") && supabasePublic?.auth?.signInWithPassword) {
        const { data, error } = await supabasePublic.auth.signInWithPassword({
          email: cleanId,
          password,
        });

        if (!error && data?.user) {
          if (typeof window !== "undefined") {
            window.sessionStorage.setItem("laporku_admin_auth", "1");
            window.sessionStorage.setItem(
              "laporku_admin_user",
              data.user.email || cleanId
            );
          }
          router.push("/admin");
          router.refresh();
          return;
        }
      }

      // Cek kredensial petugas/admin lokal
      const normalized = cleanId.toLowerCase();
      const cocokUser =
        normalized === ADMIN_EMAIL.toLowerCase() ||
        normalized === "admin" ||
        normalized === "petugas";

      if (cocokUser && password === ADMIN_PASSWORD) {
        if (typeof window !== "undefined") {
          window.sessionStorage.setItem("laporku_admin_auth", "1");
          window.sessionStorage.setItem("laporku_admin_user", cleanId);
        }
        router.push("/admin");
        router.refresh();
        return;
      }

      setErrorMsg(
        "Email/username atau password tidak sesuai. Silakan coba lagi."
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="mx-auto max-w-md py-4 sm:py-8 text-rose-950">
      <div className="overflow-hidden rounded-3xl border border-pink-300 bg-white shadow-sm">
        {/* Header Gradasi Pink Pastel */}
        <div className="border-b border-pink-200 bg-gradient-to-br from-pink-200 via-pink-100 to-rose-200/85 p-6">
          <div className="inline-flex items-center gap-2 rounded-full border border-pink-300 bg-pink-50 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-pink-700">
            <span className="h-2 w-2 rounded-full bg-pink-600" />
            Portal Petugas LaporKu
          </div>
          <h1 className="mt-3 text-2xl font-bold tracking-tight text-rose-950">
            Masuk ke Akun Petugas
          </h1>
          <p className="mt-1 text-xs leading-relaxed text-rose-950/75 sm:text-sm">
            Gunakan email/username dan password untuk mengelola laporan sarana
            &amp; prasarana sekolah.
          </p>
        </div>

        {/* Form Login */}
        <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4 p-6">
          <div>
            <label
              htmlFor="login-identifier"
              className="block text-xs font-bold uppercase tracking-wider text-rose-950"
            >
              Email atau Username
            </label>
            <input
              id="login-identifier"
              type="text"
              autoComplete="username"
              value={identifier}
              onChange={(e) => setIdentifier(e.target.value)}
              placeholder="admin atau admin@laporku.sch.id"
              className="mt-1.5 w-full rounded-xl border border-pink-200 bg-pink-50/40 px-3.5 py-2.5 text-sm text-rose-950 placeholder:text-rose-900/45 focus:border-pink-400 focus:bg-white focus:outline-hidden"
            />
          </div>

          <div>
            <label
              htmlFor="login-password"
              className="block text-xs font-bold uppercase tracking-wider text-rose-950"
            >
              Password
            </label>
            <div className="relative mt-1.5">
              <input
                id="login-password"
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
            {submitting ? "Memproses..." : "Login"}
          </button>

          <div className="rounded-2xl border border-pink-200 bg-pink-50/75 p-3.5 text-xs text-rose-950/75">
            <p className="font-bold text-rose-950">Akun Bawaan:</p>
            <p className="mt-0.5 font-mono text-[11px] text-rose-900">
              Username: <span className="font-bold">admin</span> • Password:{" "}
              <span className="font-bold">{ADMIN_PASSWORD}</span>
            </p>
          </div>

          <div className="border-t border-pink-100 pt-3 text-center text-xs">
            <Link
              href="/"
              className="font-semibold text-rose-900/75 hover:text-pink-700 hover:underline"
            >
              ← Kembali ke Beranda
            </Link>
          </div>
        </form>
      </div>
    </div>
  );
}
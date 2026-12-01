"use server";

import { setAdminSessionCookie, verifyAdminCredentials } from "@/lib/auth";

export async function loginAdminAction(
  identifier: string,
  password: string
): Promise<{ ok: boolean; user?: string; message?: string }> {
  const cleanId = identifier.trim();
  if (!cleanId || !password) {
    return {
      ok: false,
      message: "Silakan masukkan email/username dan password terlebih dahulu.",
    };
  }

  if (!process.env.ADMIN_PASSWORD) {
    return {
      ok: false,
      message: "ADMIN_PASSWORD belum diatur di file .env.",
    };
  }

  const adminEmail = (
    process.env.NEXT_PUBLIC_ADMIN_EMAIL ||
    process.env.ADMIN_EMAIL ||
    "admin@laporku.sch.id"
  ).toLowerCase();

  const normalized = cleanId.toLowerCase();
  const cocokUser =
    normalized === adminEmail ||
    normalized === "admin" ||
    normalized === "petugas";

  if (!cocokUser || !verifyAdminCredentials(password)) {
    return {
      ok: false,
      message: "Email/username atau password tidak sesuai. Silakan coba lagi.",
    };
  }

  await setAdminSessionCookie();

  return {
    ok: true,
    user: cleanId,
  };
}
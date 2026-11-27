import "server-only";
import crypto from "crypto";
import { cookies } from "next/headers";

const ADMIN_COOKIE_NAME = "laporku_admin_session";

function getSessionSecret(): string {
  const secret = process.env.SESSION_SECRET;
  if (!secret || secret.length < 16) {
    throw new Error(
      "SESSION_SECRET belum diatur atau minimal 16 karakter di environment."
    );
  }
  return secret;
}

function signToken(payloadB64: string, secret: string): string {
  return crypto
    .createHmac("sha256", secret)
    .update(payloadB64)
    .digest("base64url");
}

function safeCompare(a: string, b: string): boolean {
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

export function verifyAdminCredentials(password: string): boolean {
  const adminPassword = process.env.ADMIN_PASSWORD;
  if (!adminPassword || !password) return false;
  return safeCompare(password, adminPassword);
}

export async function setAdminSessionCookie(): Promise<void> {
  const secret = getSessionSecret();
  const exp = Date.now() + 1000 * 60 * 60 * 12; // 12 jam
  const payloadB64 = Buffer.from(
    JSON.stringify({ role: "admin", exp }),
    "utf8"
  ).toString("base64url");
  const signature = signToken(payloadB64, secret);
  const token = `${payloadB64}.${signature}`;

  const cookieStore = await cookies();
  cookieStore.set(ADMIN_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 12,
  });
}

export async function clearAdminSessionCookie(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.delete(ADMIN_COOKIE_NAME);
}

export async function isAdminAuthenticated(): Promise<boolean> {
  try {
    const secret = getSessionSecret();
    const cookieStore = await cookies();
    const token = cookieStore.get(ADMIN_COOKIE_NAME)?.value;
    if (!token) return false;

    const parts = token.split(".");
    if (parts.length !== 2) return false;
    const [payloadB64, signature] = parts;

    const expectedSig = signToken(payloadB64, secret);
    if (!safeCompare(signature, expectedSig)) return false;

    const decoded = JSON.parse(
      Buffer.from(payloadB64, "base64url").toString("utf8")
    ) as { role?: string; exp?: number };

    if (decoded.role !== "admin") return false;
    if (typeof decoded.exp !== "number" || Date.now() > decoded.exp) {
      return false;
    }

    return true;
  } catch {
    return false;
  }
}

export async function requireAdmin(): Promise<void> {
  const ok = await isAdminAuthenticated();
  if (!ok) {
    throw new Error("Akses ditolak: Anda belum login sebagai admin.");
  }
}
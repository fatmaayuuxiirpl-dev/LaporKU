import Link from "next/link";
import { supabasePublic } from "@/lib/supabase";

export const dynamic = "force-dynamic";

type KategoriRow = {
  id: string;
  nama: string;
  slug: string;
};

type LaporanRow = {
  id: string;
  kode_laporan: string;
  judul: string;
  lokasi: string;
  status: "baru" | "diproses" | "selesai" | string;
  jumlah_dukungan: number | null;
  created_at: string;
  kategori?: KategoriRow | KategoriRow[] | null;
};

function getKategoriNama(kategori: LaporanRow["kategori"]): string {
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

export default async function HomePage() {
  const [{ data: allReports }, { data: terbaru }, { data: terpopuler }] =
    await Promise.all([
      supabasePublic
        .from("laporan")
        .select("id, status, jumlah_dukungan"),
      supabasePublic
        .from("laporan")
        .select(
          "id, kode_laporan, judul, lokasi, status, jumlah_dukungan, created_at, kategori:kategori_id(id, nama, slug)"
        )
        .order("created_at", { ascending: false })
        .limit(4),
      supabasePublic
        .from("laporan")
        .select(
          "id, kode_laporan, judul, lokasi, status, jumlah_dukungan, created_at, kategori:kategori_id(id, nama, slug)"
        )
        .order("jumlah_dukungan", { ascending: false })
        .order("created_at", { ascending: false })
        .limit(4),
    ]);

  const daftarSemua = (allReports ?? []) as Pick<
    LaporanRow,
    "id" | "status" | "jumlah_dukungan"
  >[];

  const totalLaporan = daftarSemua.length;
  const jumlahBaru = daftarSemua.filter((item) => item.status === "baru").length;
  const jumlahDiproses = daftarSemua.filter(
    (item) => item.status === "diproses"
  ).length;
  const jumlahSelesai = daftarSemua.filter(
    (item) => item.status === "selesai"
  ).length;

  const laporanTerbaru = (terbaru ?? []) as LaporanRow[];
  const laporanTerpopuler = (terpopuler ?? []) as LaporanRow[];

  const statCards = [
    {
      label: "Total Laporan",
      value: totalLaporan,
      desc: "Seluruh aduan tercatat",
      tone: "from-pink-500 to-rose-500 text-white",
      cardTone: "border-pink-200/90 bg-white/95",
    },
    {
      label: "Status Baru",
      value: jumlahBaru,
      desc: "Menunggu peninjauan",
      tone: "bg-pink-100 text-pink-800",
      cardTone: "border-pink-200/80 bg-white/90",
    },
    {
      label: "Sedang Diproses",
      value: jumlahDiproses,
      desc: "Dalam penanganan sarpras",
      tone: "bg-amber-100 text-amber-800",
      cardTone: "border-amber-200/70 bg-white/90",
    },
    {
      label: "Sudah Selesai",
      value: jumlahSelesai,
      desc: "Perbaikan rampung",
      tone: "bg-emerald-100 text-emerald-800",
      cardTone: "border-emerald-200/70 bg-white/90",
    },
  ];

  return (
    <div className="space-y-12">
      {/* Hero Section */}
      <section className="relative overflow-hidden rounded-3xl border border-pink-200/90 bg-gradient-to-br from-white via-pink-50/70 to-rose-100/70 p-6 shadow-sm sm:p-10">
        <div className="max-w-3xl space-y-5">
          <span className="inline-flex items-center gap-2 rounded-full border border-pink-200 bg-white/90 px-3.5 py-1.5 text-xs font-semibold text-pink-800 shadow-2xs">
            <span className="h-2 w-2 rounded-full bg-pink-600" />
            Portal Aduan Fasilitas &amp; Sarpras Sekolah
          </span>

          <h1 className="text-3xl font-extrabold tracking-tight text-pink-950 sm:text-4xl lg:text-[2.65rem] lg:leading-[1.15]">
            Laporkan Kerusakan Fasilitas Sekolah dengan{" "}
            <span className="bg-gradient-to-r from-pink-600 to-rose-600 bg-clip-text text-transparent">
              Cepat &amp; Transparan
            </span>
          </h1>

          <p className="max-w-2xl text-sm leading-relaxed text-rose-950/75 sm:text-base">
            Temukan kursi patah, proyektor mati, kebocoran atap, atau kendala
            fasilitas lainnya di lingkungan sekolah? Kirim laporanmu, dukung
            laporan prioritas, dan pantau progresnya menggunakan kode unik.
          </p>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <Link
              href="/lapor"
              className="inline-flex items-center justify-center rounded-2xl bg-gradient-to-r from-pink-600 to-rose-600 px-5 py-3 text-sm font-semibold text-white shadow-md shadow-pink-200/80 transition hover:from-pink-700 hover:to-rose-700"
            >
              + Buat Laporan Baru
            </Link>
            <Link
              href="/laporan"
              className="inline-flex items-center justify-center rounded-2xl border border-pink-200 bg-white px-5 py-3 text-sm font-semibold text-pink-950 transition hover:border-pink-300 hover:bg-pink-50"
            >
              Lihat Semua Laporan
            </Link>
            <Link
              href="/lacak"
              className="inline-flex items-center justify-center rounded-2xl border border-rose-200/80 bg-rose-50/70 px-5 py-3 text-sm font-semibold text-rose-900 transition hover:bg-rose-100/80"
            >
              Lacak Kode Laporan
            </Link>
          </div>
        </div>
      </section>

      {/* Statistik Ringkas */}
      <section aria-label="Ringkasan status laporan" className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {statCards.map((stat, idx) => (
          <div
            key={stat.label}
            className={`rounded-2xl border p-5 shadow-2xs transition hover:-translate-y-0.5 hover:shadow-sm ${stat.cardTone}`}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold uppercase tracking-wider text-rose-900/65">
                {stat.label}
              </span>
              <span
                className={`rounded-xl px-2.5 py-1 text-xs font-bold ${
                  idx === 0
                    ? `bg-gradient-to-r ${stat.tone}`
                    : stat.tone
                }`}
              >
                {stat.value}
              </span>
            </div>
            <p className="mt-3 text-2xl font-extrabold text-pink-950">
              {stat.value}
            </p>
            <p className="mt-1 text-xs text-rose-900/70">{stat.desc}</p>
          </div>
        ))}
      </section>

      {/* Dua Kolom: Laporan Terbaru & Paling Didukung */}
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-2">
        {/* Laporan Terbaru */}
        <section className="space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-lg font-bold text-pink-950">
                Laporan Terbaru
              </h2>
              <p className="text-xs text-rose-900/70">
                Aduan fasilitas yang baru saja masuk
              </p>
            </div>
            <Link
              href="/laporan"
              className="text-xs font-semibold text-pink-700 hover:text-pink-800 hover:underline"
            >
              Lihat semua →
            </Link>
          </div>

          {laporanTerbaru.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-pink-300 bg-white/80 p-8 text-center">
              <p className="text-sm font-semibold text-pink-950">
                Belum ada laporan masuk
              </p>
              <p className="mt-1 text-xs text-rose-900/70">
                Jadilah yang pertama melaporkan kerusakan fasilitas sekolah.
              </p>
            </div>
          ) : (
            <div className="space-y-3.5">
              {laporanTerbaru.map((item) => {
                const badge = getStatusBadge(item.status);
                return (
                  <Link
                    key={item.id}
                    href={`/laporan/${encodeURIComponent(item.kode_laporan)}`}
                    className="block rounded-2xl border border-pink-200/80 bg-white/95 p-4 shadow-2xs transition hover:-translate-y-0.5 hover:border-pink-300 hover:shadow-sm"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="rounded-lg bg-pink-50 px-2.5 py-1 font-mono text-xs font-bold text-pink-800">
                        {item.kode_laporan}
                      </span>
                      <span
                        className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${badge.className}`}
                      >
                        {badge.label}
                      </span>
                    </div>

                    <h3 className="mt-2.5 text-sm font-bold text-pink-950 sm:text-base">
                      {item.judul}
                    </h3>

                    <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-xs text-rose-900/70">
                      <span>
                        {getKategoriNama(item.kategori)} • {item.lokasi}
                      </span>
                      <span>
                        {formatTanggal(item.created_at)} •{" "}
                        <strong className="text-pink-800">
                          {item.jumlah_dukungan ?? 0}
                        </strong>{" "}
                        dukungan
                      </span>
                    </div>
                  </Link>
                );
              })}
            </div>
          )}
        </section>

        {/* Paling Didukung */}
        <section className="space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-lg font-bold text-pink-950">
                Paling Banyak Didukung
              </h2>
              <p className="text-xs text-rose-900/70">
                Laporan dengan dukungan warga sekolah terbanyak
              </p>
            </div>
            <Link
              href="/laporan"
              className="text-xs font-semibold text-pink-700 hover:text-pink-800 hover:underline"
            >
              Jelajahi →
            </Link>
          </div>

          {laporanTerpopuler.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-pink-300 bg-white/80 p-8 text-center">
              <p className="text-sm font-semibold text-pink-950">
                Belum ada dukungan tercatat
              </p>
              <p className="mt-1 text-xs text-rose-900/70">
                Buka detail laporan untuk memberikan dukungan pada fasilitas prioritas.
              </p>
            </div>
          ) : (
            <div className="space-y-3.5">
              {laporanTerpopuler.map((item, index) => {
                const badge = getStatusBadge(item.status);
                return (
                  <Link
                    key={item.id}
                    href={`/laporan/${encodeURIComponent(item.kode_laporan)}`}
                    className="block rounded-2xl border border-pink-200/80 bg-white/95 p-4 shadow-2xs transition hover:-translate-y-0.5 hover:border-pink-300 hover:shadow-sm"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="flex h-6 w-6 items-center justify-center rounded-full bg-gradient-to-br from-pink-500 to-rose-600 text-[11px] font-bold text-white">
                          #{index + 1}
                        </span>
                        <span className="rounded-lg bg-pink-50 px-2.5 py-1 font-mono text-xs font-bold text-pink-800">
                          {item.kode_laporan}
                        </span>
                      </div>
                      <span
                        className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${badge.className}`}
                      >
                        {badge.label}
                      </span>
                    </div>

                    <h3 className="mt-2.5 text-sm font-bold text-pink-950 sm:text-base">
                      {item.judul}
                    </h3>

                    <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-xs text-rose-900/70">
                      <span>
                        {getKategoriNama(item.kategori)} • {item.lokasi}
                      </span>
                      <span className="rounded-full bg-pink-100/80 px-2.5 py-0.5 font-semibold text-pink-900">
                        ♥ {item.jumlah_dukungan ?? 0} dukungan
                      </span>
                    </div>
                  </Link>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
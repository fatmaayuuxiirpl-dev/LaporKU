import Link from "next/link";
import { supabasePublic } from "@/lib/supabase";

export const dynamic = "force-dynamic";

type KategoriInfo = {
  id: string;
  nama: string;
  slug: string;
};

type AdminLaporanRow = {
  id: string;
  kode_laporan: string;
  judul: string;
  lokasi: string;
  status: "baru" | "diproses" | "selesai" | string;
  jumlah_dukungan: number | null;
  created_at: string;
  kategori?: KategoriInfo | KategoriInfo[] | null;
};

function getKategoriNama(kategori: AdminLaporanRow["kategori"]): string {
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

export default async function AdminDashboardPage() {
  const [{ data: allLaporan }, { data: kategoriRows }] = await Promise.all([
    supabasePublic
      .from("laporan")
      .select(
        "id, kode_laporan, judul, lokasi, status, jumlah_dukungan, created_at, kategori:kategori_id(id, nama, slug)"
      )
      .order("created_at", { ascending: false }),
    supabasePublic.from("kategori").select("id"),
  ]);

  const daftarLaporan = (allLaporan ?? []) as AdminLaporanRow[];
  const totalKategori = (kategoriRows ?? []).length;

  const totalLaporan = daftarLaporan.length;
  const jumlahBaru = daftarLaporan.filter((item) => item.status === "baru").length;
  const jumlahDiproses = daftarLaporan.filter(
    (item) => item.status === "diproses"
  ).length;
  const jumlahSelesai = daftarLaporan.filter(
    (item) => item.status === "selesai"
  ).length;
  const totalDukungan = daftarLaporan.reduce(
    (acc, item) => acc + (item.jumlah_dukungan ?? 0),
    0
  );

  const laporanTerbaru = daftarLaporan.slice(0, 6);

  const summaryCards = [
    {
      label: "Total Laporan",
      value: totalLaporan,
      sub: `${totalDukungan} total dukungan`,
      badgeClass: "bg-gradient-to-r from-pink-600 to-rose-600 text-white",
    },
    {
      label: "Perlu Ditinjau (Baru)",
      value: jumlahBaru,
      sub: "Menunggu verifikasi & proses",
      badgeClass: "bg-pink-100 text-pink-900",
    },
    {
      label: "Sedang Diproses",
      value: jumlahDiproses,
      sub: "Dalam penanganan sarpras",
      badgeClass: "bg-amber-100 text-amber-900",
    },
    {
      label: "Selesai Diperbaiki",
      value: jumlahSelesai,
      sub: `${totalKategori} kategori aktif`,
      badgeClass: "bg-emerald-100 text-emerald-900",
    },
  ];

  return (
    <div className="space-y-8">
      {/* Header Dashboard */}
      <section className="flex flex-col justify-between gap-4 rounded-3xl border border-pink-200/90 bg-gradient-to-br from-white via-pink-50/75 to-rose-100/65 p-6 shadow-2xs sm:flex-row sm:items-center sm:p-8">
        <div className="space-y-1.5">
          <span className="inline-block rounded-full border border-pink-200 bg-white px-3.5 py-1 text-xs font-semibold text-pink-800">
            Dashboard Pengelola Sarpras
          </span>
          <h1 className="text-2xl font-extrabold tracking-tight text-pink-950 sm:text-3xl">
            Panel Admin LaporKu
          </h1>
          <p className="text-sm text-rose-950/75">
            Pantau statistik kerusakan fasilitas, kelola status penanganan
            laporan, dan atur kategori fasilitas sekolah.
          </p>
        </div>

        <div className="flex flex-wrap gap-2.5">
          <Link
            href="/admin/laporan"
            className="rounded-2xl bg-gradient-to-r from-pink-600 to-rose-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm shadow-pink-200 transition hover:from-pink-700 hover:to-rose-700"
          >
            Kelola Laporan
          </Link>
          <Link
            href="/admin/kategori"
            className="rounded-2xl border border-pink-200 bg-white px-4 py-2.5 text-sm font-semibold text-pink-950 transition hover:bg-pink-50"
          >
            Kelola Kategori
          </Link>
        </div>
      </section>

      {/* Kartu Statistik */}
      <section
        aria-label="Statistik laporan admin"
        className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4"
      >
        {summaryCards.map((card) => (
          <div
            key={card.label}
            className="rounded-2xl border border-pink-200/85 bg-white/95 p-5 shadow-2xs transition hover:-translate-y-0.5 hover:shadow-sm"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold uppercase tracking-wider text-rose-900/65">
                {card.label}
              </span>
              <span
                className={`rounded-xl px-2.5 py-1 text-xs font-extrabold ${card.badgeClass}`}
              >
                {card.value}
              </span>
            </div>
            <p className="mt-3 text-3xl font-extrabold text-pink-950">
              {card.value}
            </p>
            <p className="mt-1 text-xs text-rose-900/70">{card.sub}</p>
          </div>
        ))}
      </section>

      {/* Menu Navigasi Cepat */}
      <section className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <Link
          href="/admin/laporan"
          className="group rounded-2xl border border-pink-200/85 bg-white/95 p-5 shadow-2xs transition hover:-translate-y-0.5 hover:border-pink-300 hover:shadow-sm"
        >
          <div className="flex items-center justify-between">
            <span className="rounded-xl bg-pink-100 px-3 py-1 text-xs font-bold text-pink-900">
              Manajemen Aduan
            </span>
            <span className="text-sm font-bold text-pink-700 transition group-hover:translate-x-0.5">
              Kelola →
            </span>
          </div>
          <h2 className="mt-3 text-base font-extrabold text-pink-950">
            Daftar &amp; Pembaruan Status Laporan
          </h2>
          <p className="mt-1 text-xs leading-relaxed text-rose-950/75">
            Tinjau semua laporan yang masuk, ubah status menjadi Diproses atau
            Selesai, serta buka detail penanganan per laporan.
          </p>
        </Link>

        <Link
          href="/admin/kategori"
          className="group rounded-2xl border border-pink-200/85 bg-white/95 p-5 shadow-2xs transition hover:-translate-y-0.5 hover:border-pink-300 hover:shadow-sm"
        >
          <div className="flex items-center justify-between">
            <span className="rounded-xl bg-rose-100 px-3 py-1 text-xs font-bold text-rose-900">
              Master Data
            </span>
            <span className="text-sm font-bold text-rose-700 transition group-hover:translate-x-0.5">
              Atur →
            </span>
          </div>
          <h2 className="mt-3 text-base font-extrabold text-pink-950">
            Kategori Fasilitas Sekolah
          </h2>
          <p className="mt-1 text-xs leading-relaxed text-rose-950/75">
            Tambah atau kelola kategori kerusakan seperti Ruang Kelas, Laboratorium,
            Toilet, Listrik, atau Fasilitas Umum.
          </p>
        </Link>
      </section>

      {/* Tabel Ringkas Laporan Terbaru */}
      <section className="space-y-4 rounded-3xl border border-pink-200/85 bg-white/95 p-6 shadow-2xs">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-lg font-extrabold text-pink-950">
              Laporan Terbaru Masuk
            </h2>
            <p className="text-xs text-rose-900/70">
              6 laporan paling akhir tercatat di sistem
            </p>
          </div>
          <Link
            href="/admin/laporan"
            className="text-xs font-bold text-pink-700 hover:underline"
          >
            Lihat semua laporan →
          </Link>
        </div>

        {laporanTerbaru.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-pink-300 bg-pink-50/40 p-8 text-center">
            <p className="text-sm font-bold text-pink-950">
              Belum ada laporan yang tercatat
            </p>
            <p className="mt-1 text-xs text-rose-900/70">
              Laporan baru dari warga sekolah akan muncul di sini secara otomatis.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-pink-200/80 text-xs font-bold uppercase tracking-wider text-rose-900/65">
                  <th className="py-3 pr-4">Kode</th>
                  <th className="py-3 pr-4">Judul &amp; Lokasi</th>
                  <th className="py-3 pr-4">Kategori</th>
                  <th className="py-3 pr-4">Status</th>
                  <th className="py-3 pr-4">Dukungan</th>
                  <th className="py-3 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-pink-100">
                {laporanTerbaru.map((item) => {
                  const badge = getStatusBadge(item.status);
                  return (
                    <tr
                      key={item.id}
                      className="transition hover:bg-pink-50/50"
                    >
                      <td className="py-3.5 pr-4 align-top font-mono text-xs font-bold text-pink-800">
                        {item.kode_laporan}
                      </td>
                      <td className="py-3.5 pr-4 align-top">
                        <p className="font-bold text-pink-950">{item.judul}</p>
                        <p className="text-xs text-rose-900/70">
                          {item.lokasi} • {formatTanggal(item.created_at)}
                        </p>
                      </td>
                      <td className="py-3.5 pr-4 align-top text-xs font-medium text-pink-950">
                        {getKategoriNama(item.kategori)}
                      </td>
                      <td className="py-3.5 pr-4 align-top">
                        <span
                          className={`inline-block rounded-full border px-2.5 py-0.5 text-xs font-semibold ${badge.className}`}
                        >
                          {badge.label}
                        </span>
                      </td>
                      <td className="py-3.5 pr-4 align-top text-xs font-bold text-pink-900">
                        ♥ {item.jumlah_dukungan ?? 0}
                      </td>
                      <td className="py-3.5 text-right align-top">
                        <Link
                          href={`/admin/laporan/${encodeURIComponent(item.id)}`}
                          className="inline-block rounded-xl border border-pink-200 bg-pink-50 px-3 py-1.5 text-xs font-bold text-pink-900 transition hover:bg-pink-100"
                        >
                          Kelola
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
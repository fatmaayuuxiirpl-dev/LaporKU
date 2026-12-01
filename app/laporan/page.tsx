"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { supabasePublic } from "@/lib/supabase";

type RawLaporan = Record<string, unknown> & {
  id?: string | number;
  kode?: string | null;
  kode_laporan?: string | null;
  kategori_id?: string | number | null;
  judul?: string | null;
  deskripsi?: string | null;
  lokasi?: string | null;
  pelapor?: string | null;
  status?: string | null;
  dukungan?: number | null;
  jumlah_dukungan?: number | null;
  votes?: number | null;
  created_at?: string | null;
};

type KategoriInfo = {
  nama: string;
  subkategori: string;
  ikon: "ac" | "proyektor" | "air" | "mebel" | "listrik";
};

const KATEGORI_BY_ID: Record<string, KategoriInfo> = {
  "1": {
    nama: "PENDINGIN RUANGAN",
    subkategori: "Unit AC & Pengatur Suhu",
    ikon: "ac",
  },
  "2": {
    nama: "PROYEKTOR & AUDIO",
    subkategori: "Perangkat Presentasi & Kabel",
    ikon: "proyektor",
  },
  "3": {
    nama: "SANITASI & AIR",
    subkategori: "Keran, Wastafel & Saluran Air",
    ikon: "air",
  },
  "4": {
    nama: "MEJA & KURSI",
    subkategori: "Perabot & Mebel Sekolah",
    ikon: "mebel",
  },
  "5": {
    nama: "LISTRIK & PENERANGAN",
    subkategori: "Lampu, Stopkontak & Instalasi",
    ikon: "listrik",
  },
};

export type LaporanItem = {
  id: string;
  kode: string;
  kategoriId: string;
  judul: string;
  deskripsi: string;
  lokasi: string;
  pelapor: string;
  status: "baru" | "diproses" | "selesai";
  kategori: string;
  subkategori: string;
  ikon: KategoriInfo["ikon"];
  dukungan: number;
  tanggal: string;
  rawRow: RawLaporan;
};

function normalisasiStatus(raw: unknown): "baru" | "diproses" | "selesai" {
  const val = String(raw ?? "").toLowerCase().trim();
  if (val === "diproses" || val === "dalam proses") return "diproses";
  if (val === "selesai") return "selesai";
  return "baru";
}

function labelStatus(status: "baru" | "diproses" | "selesai") {
  if (status === "diproses") return "Diproses";
  if (status === "selesai") return "Selesai";
  return "Baru";
}

function badgeStatusClass(status: "baru" | "diproses" | "selesai") {
  if (status === "diproses") {
    return "bg-pink-600 text-white border-pink-600";
  }
  if (status === "selesai") {
    return "border-pink-300 bg-pink-100 text-rose-950";
  }
  return "border-pink-300 bg-pink-50 text-pink-700";
}

function formatTanggal(raw: unknown): string {
  if (!raw) return "30 Nov 2026";
  const d = new Date(String(raw));
  if (Number.isNaN(d.getTime())) return String(raw);
  return d.toLocaleDateString("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function getInfoKategori(kategoriIdRaw: unknown, judul: string): KategoriInfo {
  const key = String(kategoriIdRaw ?? "").trim();
  if (KATEGORI_BY_ID[key]) {
    return KATEGORI_BY_ID[key];
  }

  const j = judul.toLowerCase();
  if (j.includes("ac") || j.includes("remote")) return KATEGORI_BY_ID["1"];
  if (j.includes("proyektor") || j.includes("hdmi")) return KATEGORI_BY_ID["2"];
  if (j.includes("kran") || j.includes("air") || j.includes("wastafel"))
    return KATEGORI_BY_ID["3"];
  if (j.includes("kursi") || j.includes("meja")) return KATEGORI_BY_ID["4"];
  return KATEGORI_BY_ID["5"];
}

function IkonKategori({ ikon }: { ikon: KategoriInfo["ikon"] }) {
  if (ikon === "ac") {
    return (
      <svg
        viewBox="0 0 24 24"
        className="h-5 w-5"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
      >
        <rect x="3" y="5" width="18" height="8" rx="2" />
        <path d="M7 10h10" />
        <path d="M8 16v3M12 16v4M16 16v3" />
      </svg>
    );
  }

  if (ikon === "proyektor") {
    return (
      <svg
        viewBox="0 0 24 24"
        className="h-5 w-5"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
      >
        <rect x="3" y="6" width="18" height="10" rx="2" />
        <circle cx="12" cy="11" r="2.2" />
        <path d="M8 19h8" />
      </svg>
    );
  }

  if (ikon === "air") {
    return (
      <svg
        viewBox="0 0 24 24"
        className="h-5 w-5"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
      >
        <path d="M4 9h10a4 4 0 0 1 4 4v2h-4v-2H4V9Z" />
        <path d="M16 15c0 2-1.5 3.5-1.5 4.5a1.5 1.5 0 0 0 3 0c0-1-1.5-2.5-1.5-4.5Z" />
      </svg>
    );
  }

  if (ikon === "mebel") {
    return (
      <svg
        viewBox="0 0 24 24"
        className="h-5 w-5"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
      >
        <path d="M5 10h14v3H5z" />
        <path d="M7 13v7M17 13v7M8 10V6h4v4" />
      </svg>
    );
  }

  return (
    <svg
      viewBox="0 0 24 24"
      className="h-5 w-5"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
    >
      <path d="M13 2 4 14h7l-1 8 9-12h-7l1-8Z" />
    </svg>
  );
}

export default function DaftarLaporanPage() {
  const [items, setItems] = useState<LaporanItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [selectedKategori, setSelectedKategori] = useState("ALL");
  const [selectedStatus, setSelectedStatus] = useState("ALL");
  const [supportedIds, setSupportedIds] = useState<string[]>([]);
  const [activeDetail, setActiveDetail] = useState<LaporanItem | null>(null);

  useEffect(() => {
    let active = true;

    async function muatLaporan() {
      setLoading(true);
      try {
        const { data, error } = await supabasePublic
          .from("laporan")
          .select("*")
          .order("id", { ascending: false });

        if (!active || error || !Array.isArray(data)) {
          if (active) setItems([]);
          return;
        }

        const mapped: LaporanItem[] = (data as RawLaporan[]).map((row, index) => {
          const judulText =
            typeof row.judul === "string" && row.judul.trim()
              ? row.judul.trim()
              : "Laporan Fasilitas Sekolah";
          const infoKat = getInfoKategori(row.kategori_id, judulText);
          const rawDukungan =
            row.dukungan ?? row.jumlah_dukungan ?? row.votes ?? 0;
          const dukunganNum = Number(rawDukungan);

          return {
            id: String(row.id ?? index + 1),
            kode: String(
              row.kode ??
                row.kode_laporan ??
                `LP-${String(row.id ?? index + 1).padStart(4, "0")}`
            ),
            kategoriId: String(row.kategori_id ?? ""),
            judul: judulText,
            deskripsi:
              typeof row.deskripsi === "string" && row.deskripsi.trim()
                ? row.deskripsi.trim()
                : "Tidak ada uraian tambahan.",
            lokasi:
              typeof row.lokasi === "string" && row.lokasi.trim()
                ? row.lokasi.trim()
                : "Lingkungan Sekolah",
            pelapor:
              typeof row.pelapor === "string" && row.pelapor.trim()
                ? row.pelapor.trim()
                : "Warga Sekolah",
            status: normalisasiStatus(row.status),
            kategori: infoKat.nama,
            subkategori: infoKat.subkategori,
            ikon: infoKat.ikon,
            dukungan: Number.isFinite(dukunganNum) ? dukunganNum : 0,
            tanggal: formatTanggal(row.created_at),
            rawRow: row,
          };
        });

        setItems(mapped);
      } finally {
        if (active) setLoading(false);
      }
    }

    void muatLaporan();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!activeDetail) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setActiveDetail(null);
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [activeDetail]);

  const kategoriOptions = useMemo(() => {
    const setKat = new Set<string>();
    items.forEach((item) => {
      if (item.kategori) setKat.add(item.kategori);
    });
    return Array.from(setKat);
  }, [items]);

  const filteredItems = useMemo(() => {
    const q = search.trim().toLowerCase();
    return items.filter((item) => {
      const cocokKategori =
        selectedKategori === "ALL" || item.kategori === selectedKategori;
      const cocokStatus =
        selectedStatus === "ALL" || item.status === selectedStatus;
      const cocokQuery =
        !q ||
        item.kode.toLowerCase().includes(q) ||
        item.judul.toLowerCase().includes(q) ||
        item.lokasi.toLowerCase().includes(q) ||
        item.pelapor.toLowerCase().includes(q) ||
        item.deskripsi.toLowerCase().includes(q);
      return cocokKategori && cocokStatus && cocokQuery;
    });
  }, [items, search, selectedKategori, selectedStatus]);

  async function handleDukung(id: string) {
    const sudahDidukung = supportedIds.includes(id);
    const delta = sudahDidukung ? -1 : 1;

    setSupportedIds((prev) =>
      sudahDidukung ? prev.filter((item) => item !== id) : [...prev, id]
    );

    let nextCount = 0;
    setItems((prev) =>
      prev.map((item) => {
        if (item.id !== id) return item;
        nextCount = Math.max(0, item.dukungan + delta);
        setActiveDetail((curr) =>
          curr && curr.id === id ? { ...curr, dukungan: nextCount } : curr
        );
        return { ...item, dukungan: nextCount };
      })
    );

    const target = items.find((i) => i.id === id);
    if (!target) return;

    const kolomDukungan =
      "jumlah_dukungan" in target.rawRow
        ? "jumlah_dukungan"
        : "votes" in target.rawRow
          ? "votes"
          : "dukungan" in target.rawRow
            ? "dukungan"
            : null;

    if (kolomDukungan) {
      await supabasePublic
        .from("laporan")
        .update({ [kolomDukungan]: nextCount })
        .eq("id", target.rawRow.id ?? id);
    }
  }

  return (
    <div className="space-y-6 text-rose-950">
      {/* Filter & Pencarian */}
      <section className="rounded-2xl border border-pink-200 bg-white p-4 shadow-2xs sm:p-5">
        <p className="text-[11px] font-bold uppercase tracking-wider text-pink-700">
          Filter &amp; Pencarian Laporan
        </p>
        <div className="mt-3 grid grid-cols-1 gap-3 md:grid-cols-12">
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari kode laporan, judul kerusakan, lokasi, atau uraian..."
            className="rounded-xl border border-pink-200 bg-pink-50/35 px-3.5 py-2 text-sm text-rose-950 placeholder:text-rose-900/45 focus:border-pink-400 focus:bg-white focus:outline-hidden md:col-span-6"
          />

          <select
            value={selectedKategori}
            onChange={(e) => setSelectedKategori(e.target.value)}
            aria-label="Filter Kategori"
            className="rounded-xl border border-pink-200 bg-white px-3.5 py-2 text-sm font-medium text-rose-950 focus:border-pink-400 focus:outline-hidden md:col-span-3"
          >
            <option value="ALL">Semua Kategori</option>
            {kategoriOptions.map((kat) => (
              <option key={kat} value={kat}>
                {kat}
              </option>
            ))}
          </select>

          <select
            value={selectedStatus}
            onChange={(e) => setSelectedStatus(e.target.value)}
            aria-label="Filter Status"
            className="rounded-xl border border-pink-200 bg-white px-3.5 py-2 text-sm font-medium text-rose-950 focus:border-pink-400 focus:outline-hidden md:col-span-3"
          >
            <option value="ALL">Semua Status</option>
            <option value="baru">Baru</option>
            <option value="diproses">Diproses</option>
            <option value="selesai">Selesai</option>
          </select>
        </div>
        <p className="mt-2.5 text-xs text-rose-950/65">
          Menampilkan{" "}
          <span className="font-bold text-rose-950">{filteredItems.length}</span>{" "}
          dari{" "}
          <span className="font-bold text-rose-950">{items.length}</span>{" "}
          laporan
        </p>
      </section>

      {/* Grid Kartu Laporan */}
      {loading ? (
        <div className="rounded-2xl border border-pink-200 bg-white p-8 text-center text-sm text-rose-950/70">
          Memuat daftar laporan...
        </div>
      ) : (
        <section className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {filteredItems.map((item) => {
            const isSupported = supportedIds.includes(item.id);
            return (
              <article
                key={item.id}
                onClick={() => setActiveDetail(item)}
                className="flex cursor-pointer flex-col justify-between rounded-2xl border border-pink-200 bg-white p-5 shadow-2xs transition hover:border-pink-300"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 border-b border-pink-100 pb-3">
                    <span className="rounded-lg border border-pink-200 bg-pink-50 px-2.5 py-1 font-mono text-xs font-bold text-pink-700">
                      {item.kode}
                    </span>

                    <div className="flex items-center gap-2">
                      <span className="text-xs text-rose-950/60">
                        {item.tanggal}
                      </span>
                      <span
                        className={`rounded-full border px-2.5 py-0.5 text-xs font-bold ${badgeStatusClass(
                          item.status
                        )}`}
                      >
                        {labelStatus(item.status)}
                      </span>
                    </div>
                  </div>

                  <div className="mt-3.5 flex items-center gap-3">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-pink-200 bg-pink-50 text-pink-700">
                      <IkonKategori ikon={item.ikon} />
                    </div>
                    <div>
                      <p className="text-[11px] font-bold uppercase tracking-wider text-pink-700">
                        {item.kategori}
                      </p>
                      <p className="text-xs text-rose-950/65">
                        {item.subkategori}
                      </p>
                    </div>
                  </div>

                  <h2 className="mt-3.5 text-lg font-bold text-rose-950">
                    {item.judul}
                  </h2>
                  <p className="mt-1 line-clamp-2 text-sm text-rose-950/75">
                    {item.deskripsi}
                  </p>
                </div>

                <div className="mt-4 flex items-center justify-between gap-2 border-t border-pink-100 pt-3.5">
                  <p className="text-xs text-rose-950/70">
                    Lokasi:{" "}
                    <span className="font-bold text-rose-950">
                      {item.lokasi}
                    </span>
                  </p>

                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      void handleDukung(item.id);
                    }}
                    className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-bold transition ${
                      isSupported
                        ? "border-pink-600 bg-pink-600 text-white"
                        : "border-pink-200 bg-white text-rose-950 hover:border-pink-300 hover:bg-pink-50"
                    }`}
                  >
                    <span>Dukung</span>
                    <span
                      className={`rounded-md px-1.5 py-0.5 text-[11px] tabular-nums ${
                        isSupported
                          ? "bg-white/20 text-white"
                          : "bg-pink-100 text-pink-800"
                      }`}
                    >
                      {item.dukungan}
                    </span>
                  </button>
                </div>
              </article>
            );
          })}
        </section>
      )}

      {/* Detail Laporan 1 per 1 Saat Kartu Diklik */}
      {activeDetail && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-rose-950/40 p-4 backdrop-blur-[2px]"
          onClick={() => setActiveDetail(null)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="detail-laporan-title"
            className="w-full max-w-lg overflow-hidden rounded-3xl border border-pink-300 bg-white shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3 border-b border-pink-200 bg-gradient-to-br from-pink-200 via-pink-100 to-rose-200/85 p-5 sm:p-6">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-lg border border-pink-300 bg-white/90 px-2.5 py-0.5 font-mono text-xs font-bold text-pink-800">
                    {activeDetail.kode}
                  </span>
                  <span
                    className={`rounded-full border px-2.5 py-0.5 text-xs font-bold ${badgeStatusClass(
                      activeDetail.status
                    )}`}
                  >
                    {labelStatus(activeDetail.status)}
                  </span>
                  <span className="text-xs font-medium text-rose-950/70">
                    {activeDetail.tanggal}
                  </span>
                </div>

                <h3
                  id="detail-laporan-title"
                  className="mt-2.5 text-xl font-bold text-rose-950"
                >
                  {activeDetail.judul}
                </h3>
              </div>

              <button
                type="button"
                onClick={() => setActiveDetail(null)}
                className="rounded-xl border border-pink-300 bg-white/90 px-3 py-1.5 text-xs font-bold text-rose-950 transition hover:bg-white"
              >
                Tutup
              </button>
            </div>

            <div className="space-y-4 p-5 sm:p-6">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="rounded-2xl border border-pink-200 bg-pink-50/60 p-3.5">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-pink-700">
                    Kategori
                  </p>
                  <p className="mt-0.5 text-sm font-bold text-rose-950">
                    {activeDetail.kategori}
                  </p>
                  <p className="text-xs text-rose-950/65">
                    {activeDetail.subkategori}
                  </p>
                </div>

                <div className="rounded-2xl border border-pink-200 bg-pink-50/60 p-3.5">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-pink-700">
                    Lokasi &amp; Pelapor
                  </p>
                  <p className="mt-0.5 text-sm font-bold text-rose-950">
                    {activeDetail.lokasi}
                  </p>
                  <p className="text-xs text-rose-950/65">
                    Pelapor: {activeDetail.pelapor}
                  </p>
                </div>
              </div>

              <div className="rounded-2xl border border-pink-200 bg-white p-4">
                <p className="text-[11px] font-bold uppercase tracking-wider text-pink-700">
                  Uraian Kerusakan Lengkap
                </p>
                <p className="mt-1.5 text-sm leading-relaxed text-rose-950/85">
                  {activeDetail.deskripsi}
                </p>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-pink-100 pt-4">
                <button
                  type="button"
                  onClick={() => void handleDukung(activeDetail.id)}
                  className={`inline-flex items-center gap-2 rounded-xl border px-4 py-2 text-xs font-bold transition ${
                    supportedIds.includes(activeDetail.id)
                      ? "border-pink-600 bg-pink-600 text-white"
                      : "border-pink-300 bg-pink-50 text-pink-800 hover:bg-pink-100"
                  }`}
                >
                  <span>Dukung</span>
                  <span className="rounded-md bg-white/80 px-2 py-0.5 text-rose-950 tabular-nums">
                    {activeDetail.dukungan}
                  </span>
                </button>

                <Link
                  href={`/laporan/${encodeURIComponent(activeDetail.kode)}`}
                  className="rounded-xl bg-gradient-to-r from-pink-600 to-rose-600 px-4 py-2 text-xs font-bold text-white shadow-xs transition hover:from-pink-700 hover:to-rose-700"
                >
                  Buka Halaman Detail →
                </Link>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
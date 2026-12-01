import Link from "next/link";

export default function NotFoundPage() {
  return (
    <div className="mx-auto max-w-2xl py-8">
      <section className="rounded-3xl border border-pink-200/90 bg-gradient-to-br from-white via-pink-50/75 to-rose-100/65 p-8 text-center shadow-sm sm:p-10">
        <span className="inline-block rounded-full border border-pink-200 bg-white px-4 py-1 text-xs font-extrabold uppercase tracking-wider text-pink-800">
          Error 404
        </span>

        <h1 className="mt-4 text-3xl font-extrabold tracking-tight text-pink-950 sm:text-4xl">
          Halaman Tidak Ditemukan
        </h1>

        <p className="mx-auto mt-3 max-w-lg text-sm leading-relaxed text-rose-950/75">
          Tautan yang kamu tuju mungkin sudah dipindahkan, salah ketik, atau
          tidak tersedia lagi di portal LaporKu.
        </p>

        <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
          <Link
            href="/"
            className="rounded-2xl bg-gradient-to-r from-pink-600 to-rose-600 px-5 py-3 text-sm font-semibold text-white shadow-md shadow-pink-200/80 transition hover:from-pink-700 hover:to-rose-700"
          >
            Kembali ke Beranda
          </Link>
          <Link
            href="/laporan"
            className="rounded-2xl border border-pink-200 bg-white px-5 py-3 text-sm font-semibold text-pink-950 transition hover:bg-pink-50"
          >
            Daftar Laporan
          </Link>
          <Link
            href="/lacak"
            className="rounded-2xl border border-rose-200/80 bg-rose-50/80 px-5 py-3 text-sm font-semibold text-rose-900 transition hover:bg-rose-100"
          >
            Lacak Kode
          </Link>
        </div>
      </section>
    </div>
  );
}
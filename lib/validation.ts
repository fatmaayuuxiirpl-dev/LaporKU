export type StatusLaporan = "baru" | "diproses" | "selesai";

export interface KategoriItem {
  id: number;
  nama: string;
}

export interface LaporanItem {
  id: number;
  kode: string | null;
  kategori_id: number;
  judul: string;
  deskripsi: string;
  lokasi: string;
  pelapor: string;
  status: StatusLaporan;
  tanggapan: string | null;
  dukungan: number;
  dibuat: string;
  diperbarui: string;
}

export interface LaporanDenganKategori extends LaporanItem {
  kategori_nama: string;
}

export type FieldErrors = Partial<
  Record<
    | "kategori_id"
    | "judul"
    | "deskripsi"
    | "lokasi"
    | "pelapor"
    | "status"
    | "tanggapan"
    | "nama"
    | "password",
    string
  >
>;

const STATUS_ORDER: Record<StatusLaporan, number> = {
  baru: 1,
  diproses: 2,
  selesai: 3,
};

export function normalizeText(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

export function isValidKodeLaporan(kode: string): boolean {
  return /^LP-\d{4,}$/.test(kode.trim());
}

export function validasiKategoriInput(rawNama: unknown): {
  nama: string;
  error?: string;
} {
  const nama = normalizeText(rawNama);
  if (!nama) {
    return { nama, error: "Nama kategori wajib diisi." };
  }
  if (nama.length < 3 || nama.length > 30) {
    return { nama, error: "Nama kategori harus 3–30 huruf." };
  }
  return { nama };
}

export function validasiBuatLaporanInput(input: {
  kategori_id: unknown;
  judul: unknown;
  deskripsi: unknown;
  lokasi: unknown;
  pelapor: unknown;
}): {
  data: {
    kategori_id: number;
    judul: string;
    deskripsi: string;
    lokasi: string;
    pelapor: string;
  };
  errors: FieldErrors;
} {
  const kategoriNum = Number(input.kategori_id);
  const judul = normalizeText(input.judul);
  const deskripsi = normalizeText(input.deskripsi);
  const lokasi = normalizeText(input.lokasi);
  const pelapor = normalizeText(input.pelapor);

  const errors: FieldErrors = {};

  if (!Number.isInteger(kategoriNum) || kategoriNum <= 0) {
    errors.kategori_id = "Pilih kategori kerusakan terlebih dahulu.";
  }

  if (!judul) {
    errors.judul = "Judul laporan wajib diisi.";
  } else if (judul.length < 5 || judul.length > 80) {
    errors.judul = "Judul laporan harus 5–80 huruf.";
  }

  if (!deskripsi) {
    errors.deskripsi = "Deskripsi kerusakan wajib diisi.";
  } else if (deskripsi.length < 10 || deskripsi.length > 500) {
    errors.deskripsi = "Deskripsi kerusakan harus 10–500 huruf.";
  }

  if (!lokasi) {
    errors.lokasi = "Lokasi kerusakan wajib diisi.";
  } else if (lokasi.length < 3 || lokasi.length > 60) {
    errors.lokasi = "Lokasi kerusakan harus 3–60 huruf.";
  }

  if (!pelapor) {
    errors.pelapor = "Nama pelapor wajib diisi.";
  } else if (pelapor.length < 3 || pelapor.length > 40) {
    errors.pelapor = "Nama pelapor harus 3–40 huruf.";
  }

  return {
    data: {
      kategori_id: kategoriNum,
      judul,
      deskripsi,
      lokasi,
      pelapor,
    },
    errors,
  };
}

export function validasiUpdateLaporanAdmin(input: {
  statusLama: StatusLaporan;
  statusBaru: unknown;
  tanggapan: unknown;
}): {
  data: {
    status: StatusLaporan;
    tanggapan: string | null;
  };
  errors: FieldErrors;
} {
  const statusRaw = normalizeText(input.statusBaru);
  const tanggapanTrimmed = normalizeText(input.tanggapan);
  const errors: FieldErrors = {};

  const isValidStatus =
    statusRaw === "baru" ||
    statusRaw === "diproses" ||
    statusRaw === "selesai";

  const statusBaru: StatusLaporan = isValidStatus
    ? statusRaw
    : input.statusLama;

  if (!isValidStatus) {
    errors.status = "Status laporan tidak valid.";
  } else {
    const urutanLama = STATUS_ORDER[input.statusLama];
    const urutanBaru = STATUS_ORDER[statusBaru];

    if (urutanBaru < urutanLama || urutanBaru - urutanLama > 1) {
      errors.status =
        "Status hanya boleh maju berurutan (baru -> diproses -> selesai).";
    }
  }

  if (statusBaru === "selesai" && tanggapanTrimmed.length < 10) {
    errors.tanggapan =
      "Status selesai wajib menyertakan tanggapan minimal 10 huruf.";
  }

  return {
    data: {
      status: statusBaru,
      tanggapan: tanggapanTrimmed.length > 0 ? tanggapanTrimmed : null,
    },
    errors,
  };
}
// Data & helper kalender libur nasional Indonesia.
//
// Sumber (keduanya mengizinkan akses dari browser / CORS):
//  - api-harilibur.vercel.app : punya penanda libur nasional, tapi tidak memuat cuti bersama
//  - dayoffapi.vercel.app     : memuat libur + cuti bersama, tapi penanda `is_cuti`-nya tidak bisa dipercaya
// Keduanya digabung: tanggal yang ada di dayoffapi tapi bukan libur nasional di api-harilibur
// ditandai "cuti bersama". Kalau keduanya gagal, dipakai date.nager.at sebagai cadangan.

import axios from "axios";

export const BULAN = [
    "Januari", "Februari", "Maret", "April", "Mei", "Juni",
    "Juli", "Agustus", "September", "Oktober", "November", "Desember",
];
export const HARI = ["Minggu", "Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"];
export const HARI_SINGKAT = ["Min", "Sen", "Sel", "Rab", "Kam", "Jum", "Sab"];

const pad = (n) => String(n).padStart(2, "0");

/** month: 0-11 */
export const toKey = (year, month, day) => `${year}-${pad(month + 1)}-${pad(day)}`;

export function todayKey(date = new Date()) {
    return toKey(date.getFullYear(), date.getMonth(), date.getDate());
}

/** "2026-01-1" -> "2026-01-01" (API dayoff & harilibur tidak memakai padding) */
export function normalizeDate(str) {
    const m = /^(\d{4})-(\d{1,2})-(\d{1,2})/.exec(str ?? "");
    return m ? `${m[1]}-${pad(m[2])}-${pad(m[3])}` : null;
}

export function parseKey(key) {
    const [y, m, d] = key.split("-").map(Number);
    return { year: y, month: m - 1, day: d };
}

/** "2026-12-25" -> "Jumat, 25 Desember 2026" */
export function formatTanggal(key) {
    const { year, month, day } = parseKey(key);
    return `${HARI[new Date(year, month, day).getDay()]}, ${day} ${BULAN[month]} ${year}`;
}

/** Hari dalam seminggu (0 = Minggu) untuk sebuah key tanggal */
export function weekdayOf(key) {
    const { year, month, day } = parseKey(key);
    return new Date(year, month, day).getDay();
}

/** Selisih hari (b - a), bebas dari efek DST */
export function daysBetween(aKey, bKey) {
    const a = parseKey(aKey), b = parseKey(bKey);
    return Math.round((Date.UTC(b.year, b.month, b.day) - Date.UTC(a.year, a.month, a.day)) / 86400000);
}

/**
 * Sel kalender satu bulan, minggu dimulai hari Minggu.
 * Hasil: array datar kelipatan 7 berisi nomor hari atau null (sel kosong).
 */
export function buildMonthGrid(year, month) {
    const lead = new Date(year, month, 1).getDay();
    const total = new Date(year, month + 1, 0).getDate();
    const cells = [...Array(lead).fill(null), ...Array.from({ length: total }, (_, i) => i + 1)];
    while (cells.length % 7 !== 0) cells.push(null);
    return cells;
}

const PASKAH = /paskah|kebangkitan/i;

/**
 * Gabungkan hasil sumber data jadi daftar libur terurut: [{ date, name, type }]
 * type: "nasional" | "cuti"
 * `harilibur` / `dayoff` = array data mentah, atau null kalau sumbernya gagal diakses.
 */
export function mergeLibur({ harilibur, dayoff }) {
    const map = new Map();

    for (const h of harilibur ?? []) {
        const date = normalizeDate(h.holiday_date);
        if (date && h.is_national_holiday) {
            map.set(date, { date, name: h.holiday_name, type: "nasional" });
        }
    }

    for (const d of dayoff ?? []) {
        const date = normalizeDate(d.tanggal);
        if (!date || map.has(date)) continue;

        // Kalau daftar nasional tidak tersedia, cuti bersama tidak bisa dibedakan -> anggap nasional.
        // Paskah termasuk libur nasional walau tidak ada di api-harilibur.
        const type = harilibur === null || PASKAH.test(d.keterangan) ? "nasional" : "cuti";
        map.set(date, { date, name: d.keterangan, type });
    }

    return [...map.values()].sort((a, b) => a.date.localeCompare(b.date));
}

const asArray = (res) => (Array.isArray(res.data) ? res.data : []);

/** Ambil libur satu tahun. Mengembalikan array kosong kalau data tahun itu belum dirilis. */
export async function fetchLibur(year) {
    const opts = { timeout: 10000 };
    const [h, d] = await Promise.allSettled([
        axios.get(`https://api-harilibur.vercel.app/api?year=${year}`, opts),
        axios.get(`https://dayoffapi.vercel.app/api?year=${year}`, opts),
    ]);

    const harilibur = h.status === "fulfilled" ? asArray(h.value) : null;
    const dayoff = d.status === "fulfilled" ? asArray(d.value) : null;

    if (harilibur !== null || dayoff !== null) {
        return mergeLibur({ harilibur, dayoff });
    }

    // Kedua sumber utama gagal -> cadangan
    const res = await axios.get(`https://date.nager.at/api/v3/PublicHolidays/${year}/ID`, opts);
    return asArray(res)
        .map((x) => ({ date: normalizeDate(x.date), name: x.localName, type: "nasional" }))
        .filter((x) => x.date);
}

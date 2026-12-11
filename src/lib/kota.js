// Helper pencarian kota/kabupaten untuk jadwal sholat (api.myquran.com)

/** Samakan format nama: "KAB. SIDOARJO" / "Kabupaten Sidoarjo" / "Sidoarjo Regency" -> "sidoarjo" */
export function normalizeKota(name = "") {
    return name
        .toLowerCase()
        .replace(/[.,]/g, " ")
        .replace(/\s+/g, " ")
        .trim()
        .replace(/^(kabupaten|kab|kota|city of)\s+/, "")
        .replace(/\s+(regency|city)$/, "")
        .replace(/^administrasi\s+/, "")
        .replace(/[^a-z0-9 ]/g, "")
        .trim();
}

const ADDRESS_KEYS = ["county", "city", "town", "municipality", "state_district", "regency"];

/**
 * Cocokkan address hasil reverse-geocoding Nominatim dengan daftar kota myquran.
 * @param {Record<string,string>} address
 * @param {{id:string, lokasi:string}[]} list
 * @returns {{id:string, lokasi:string} | null}
 */
export function findKota(address, list) {
    if (!address || !list?.length) return null;

    for (const key of ADDRESS_KEYS) {
        const raw = address[key];
        if (!raw) continue;

        const core = normalizeKota(raw);
        if (!core) continue;

        const matches = list.filter((k) => normalizeKota(k.lokasi) === core);
        if (matches.length === 0) continue;
        if (matches.length === 1) return matches[0];

        // Nama kembar (mis. "KAB. BANDUNG" dan "KOTA BANDUNG"): tentukan dari petunjuk di data
        const isKota = key === "city" || /^kota\b|\bcity$/i.test(raw.trim());
        return matches.find((m) => /^KOTA\b/.test(m.lokasi) === isKota) ?? matches[0];
    }

    // DKI Jakarta: myquran hanya punya satu entri "KOTA JAKARTA", sedangkan Nominatim hanya
    // mengembalikan nama provinsi (atau wilayah seperti "Jakarta Selatan").
    if (address["ISO3166-2-lvl4"] === "ID-JK") {
        return list.find((k) => normalizeKota(k.lokasi) === "jakarta") ?? null;
    }

    return null;
}

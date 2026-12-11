<script>
    import axios from 'axios';
    import moment from 'moment';
    import { onMount } from 'svelte';
    import { findKota } from '../lib/kota.js';

    const API = "https://api.myquran.com/v2/sholat";
    const KEY_KOTA = "sholat:kota";
    const KEY_LIST = "sholat:kota-list";
    const DEFAULT_KOTA = { id: "1624", lokasi: "KAB. SIDOARJO" };
    const MAX_HASIL = 50;

    let jadwal = $state({});
    let lokasi = $state("");
    let daerah = $state("");
    let loading = $state(true);
    let error = $state(false);

    // Pilihan kota
    let ready = $state(false);
    let selected = $state(DEFAULT_KOTA);
    let kotaList = $state([]);
    let listLoading = $state(false);
    let listError = $state(false);
    let pickerOpen = $state(false);
    let query = $state("");

    // Deteksi lokasi
    let geoSupported = $state(false);
    let geoLoading = $state(false);
    let geoMessage = $state(null); // { type: "error" | "success", text }

    const waktu = [
        { key: "imsak", label: "Imsak", icon: "🌙" },
        { key: "subuh", label: "Subuh", icon: "🌌", wajib: true },
        { key: "terbit", label: "Terbit", icon: "🌅" },
        { key: "dhuha", label: "Duha", icon: "☀️" },
        { key: "dzuhur", label: "Dhuhur", icon: "🌞", wajib: true },
        { key: "ashar", label: "Ashar", icon: "🌤️", wajib: true },
        { key: "maghrib", label: "Maghrib", icon: "🌇", wajib: true },
        { key: "isya", label: "Isya", icon: "🌃", wajib: true },
    ];

    // Sholat wajib berikutnya (null kalau sudah lewat Isya)
    let berikutnya = $derived.by(() => {
        if (!jadwal?.subuh) return null;
        const now = moment();
        const next = waktu.find(
            (w) => w.wajib && moment(jadwal[w.key], "HH:mm").isAfter(now)
        );
        return next?.key ?? null;
    });

    let hasilCari = $derived.by(() => {
        const q = query.trim().toLowerCase();
        const hasil = q
            ? kotaList.filter((k) => k.lokasi.toLowerCase().includes(q))
            : kotaList;
        return hasil.slice(0, MAX_HASIL);
    });

    // ---------- localStorage (aman untuk mode private / storage diblokir) ----------
    function storageGet(key) {
        try {
            return JSON.parse(localStorage.getItem(key));
        } catch {
            return null;
        }
    }

    function storageSet(key, value) {
        try {
            localStorage.setItem(key, JSON.stringify(value));
        } catch {
            /* abaikan */
        }
    }

    // ---------- Jadwal ----------
    let requestId = 0;

    function loadJadwal(kotaId) {
        const myRequest = ++requestId;
        const tanggal = moment().format("YYYY/MM/D");
        loading = true;
        error = false;

        axios.get(`${API}/jadwal/${kotaId}/${tanggal}`).then((res) => {
            if (myRequest !== requestId) return; // sudah ada permintaan yang lebih baru
            jadwal = res.data.data.jadwal;
            lokasi = res.data.data.lokasi;
            daerah = res.data.data.daerah;
        }).catch((err) => {
            if (myRequest !== requestId) return;
            console.error("err", err);
            error = true;
        }).finally(() => {
            if (myRequest === requestId) loading = false;
        });
    }

    // ---------- Daftar kota ----------
    async function ensureKotaList() {
        if (kotaList.length > 0) return true;

        const cached = storageGet(KEY_LIST);
        if (Array.isArray(cached) && cached.length > 0) {
            kotaList = cached;
            return true;
        }

        listLoading = true;
        listError = false;
        try {
            const res = await axios.get(`${API}/kota/semua`);
            kotaList = res.data.data;
            storageSet(KEY_LIST, kotaList);
            return true;
        } catch (err) {
            console.error("err", err);
            listError = true;
            return false;
        } finally {
            listLoading = false;
        }
    }

    function pilihKota(kota) {
        selected = { id: kota.id, lokasi: kota.lokasi };
        storageSet(KEY_KOTA, selected);
        pickerOpen = false;
        query = "";
        geoMessage = null;
    }

    async function togglePicker() {
        pickerOpen = !pickerOpen;
        if (pickerOpen) await ensureKotaList();
    }

    // ---------- Lokasi saat ini ----------
    function getPosition() {
        return new Promise((resolve, reject) => {
            navigator.geolocation.getCurrentPosition(resolve, reject, {
                enableHighAccuracy: false,
                timeout: 10000,
                maximumAge: 5 * 60 * 1000,
            });
        });
    }

    async function pakaiLokasiSaya() {
        geoLoading = true;
        geoMessage = null;

        try {
            const pos = await getPosition();

            // Koordinat dibulatkan (±1 km) karena yang dibutuhkan hanya nama kota
            const lat = pos.coords.latitude.toFixed(2);
            const lon = pos.coords.longitude.toFixed(2);

            const [okList, geo] = await Promise.all([
                ensureKotaList(),
                axios.get("https://nominatim.openstreetmap.org/reverse", {
                    params: { format: "jsonv2", zoom: 10, addressdetails: 1, "accept-language": "id", lat, lon },
                }),
            ]);

            if (!okList) throw new Error("kota-list");

            const kota = findKota(geo.data?.address, kotaList);
            if (!kota) {
                geoMessage = {
                    type: "error",
                    text: "Lokasi terdeteksi, tapi kota/kabupaten-nya belum cocok dengan data jadwal. Silakan pilih manual.",
                };
                return;
            }

            pilihKota(kota);
            geoMessage = { type: "success", text: `Lokasi terdeteksi: ${kota.lokasi}` };
        } catch (err) {
            if (err?.code === 1) {
                geoMessage = { type: "error", text: "Izin lokasi ditolak. Kamu tetap bisa memilih kota secara manual." };
            } else if (err?.code === 2 || err?.code === 3) {
                geoMessage = { type: "error", text: "Lokasi tidak dapat ditentukan. Coba lagi atau pilih kota manual." };
            } else {
                geoMessage = { type: "error", text: "Gagal mendeteksi lokasi. Coba lagi atau pilih kota manual." };
            }
        } finally {
            geoLoading = false;
        }
    }

    // ---------- Lifecycle ----------
    onMount(() => {
        const saved = storageGet(KEY_KOTA);
        if (saved?.id && saved?.lokasi) selected = saved;
        geoSupported = "geolocation" in navigator;
        ready = true;
    });

    // Muat jadwal setiap kali kota berubah (setelah kota tersimpan terbaca)
    $effect(() => {
        if (!ready) return;
        loadJadwal(selected.id);
    });
</script>

<div class="card">
    <div class="card-body">
        <!-- Pilih kota -->
        <div class="mb-4">
            <button
                type="button"
                onclick={togglePicker}
                aria-expanded={pickerOpen}
                class="w-full flex items-center justify-between gap-2 min-h-11 rounded-xl border border-gray-200 bg-white px-4 py-2 text-left active:bg-gray-50"
            >
                <span class="flex items-center gap-2 min-w-0">
                    <span aria-hidden="true">📍</span>
                    <span class="truncate text-sm font-semibold text-gray-900">{selected.lokasi}</span>
                </span>
                <span class="text-xs text-indigo-600 shrink-0">{pickerOpen ? "Tutup" : "Ganti kota"}</span>
            </button>

            {#if pickerOpen}
                <div class="mt-2 rounded-xl border border-gray-200 bg-white p-2 shadow-sm">
                    <input
                        type="search"
                        bind:value={query}
                        placeholder="Cari kabupaten / kota..."
                        aria-label="Cari kabupaten atau kota"
                        autocomplete="off"
                        class="form-control"
                    />

                    <div class="mt-2 max-h-60 overflow-y-auto overscroll-contain" role="listbox" aria-label="Daftar kabupaten dan kota">
                        {#if listLoading}
                            <div class="px-3 py-3 text-sm text-gray-500">Memuat daftar kota...</div>
                        {:else if listError}
                            <div class="px-3 py-3 text-sm text-rose-600">
                                Gagal memuat daftar kota.
                                <button type="button" class="underline" onclick={ensureKotaList}>Coba lagi</button>
                            </div>
                        {:else if hasilCari.length === 0}
                            <div class="px-3 py-3 text-sm text-gray-500">Kota tidak ditemukan.</div>
                        {:else}
                            {#each hasilCari as kota (kota.id)}
                                <button
                                    type="button"
                                    role="option"
                                    aria-selected={kota.id === selected.id}
                                    onclick={() => pilihKota(kota)}
                                    class="w-full min-h-11 px-3 py-2 text-left text-sm rounded-lg
                                        {kota.id === selected.id
                                        ? 'bg-indigo-50 text-indigo-700 font-semibold'
                                        : 'text-gray-800 active:bg-gray-100 hover:bg-gray-50'}"
                                >
                                    {kota.lokasi}
                                </button>
                            {/each}
                            {#if !query.trim() && kotaList.length > MAX_HASIL}
                                <div class="px-3 py-2 text-xs text-gray-400">Ketik nama untuk mencari di {kotaList.length} kota/kabupaten.</div>
                            {/if}
                        {/if}
                    </div>
                </div>
            {/if}

            <!-- Info lokasi saat ini: tidak meminta izin sampai tombol diklik -->
            {#if geoSupported}
                <div class="mt-3 flex flex-col gap-2 rounded-xl bg-indigo-50 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
                    <p class="text-xs text-indigo-900">
                        Mau pakai lokasi saat ini? Klik tombol "Gunakan lokasi saya", lalu izinkan akses lokasi di browser.
                        Lokasi hanya dipakai untuk menentukan kota (dikirim ke OpenStreetMap) dan tidak disimpan.
                    </p>
                    <button
                        type="button"
                        onclick={pakaiLokasiSaya}
                        disabled={geoLoading}
                        class="btn btn-primary shrink-0 min-h-11 disabled:opacity-60"
                    >
                        {geoLoading ? "Mendeteksi..." : "📡 Gunakan lokasi saya"}
                    </button>
                </div>
            {/if}

            {#if geoMessage}
                <div
                    class="mt-2 text-xs {geoMessage.type === 'error' ? 'text-rose-600' : 'text-emerald-600'}"
                    role="status"
                >
                    {geoMessage.text}
                </div>
            {/if}
        </div>

        <!-- Jadwal -->
        <div class="mb-3">
            <div class="text-sm font-semibold text-gray-900">{jadwal?.tanggal ?? "Memuat jadwal..."}</div>
            {#if lokasi}
                <div class="text-xs text-gray-500">{lokasi}, {daerah}</div>
            {/if}
        </div>

        {#if error}
            <div class="text-sm text-rose-600">Gagal memuat jadwal sholat. Coba pilih kota lagi atau muat ulang halaman.</div>
        {:else}
            <ul class="grid gap-2 md:grid-cols-4" class:opacity-60={loading}>
                {#each waktu as w}
                    <li
                        class="flex items-center justify-between rounded-xl border px-4 py-3
                            {berikutnya === w.key
                            ? 'border-indigo-500 bg-indigo-50 ring-1 ring-indigo-500'
                            : 'border-gray-100 bg-white'}"
                    >
                        <span class="flex items-center gap-3">
                            <span class="text-xl" aria-hidden="true">{w.icon}</span>
                            <span class="flex flex-col">
                                <span class="text-sm font-medium {w.wajib ? 'text-gray-900' : 'text-gray-500'}">{w.label}</span>
                                {#if berikutnya === w.key}
                                    <span class="text-[11px] font-medium text-indigo-600">Berikutnya</span>
                                {/if}
                            </span>
                        </span>
                        <span class="text-lg font-semibold tabular-nums {berikutnya === w.key ? 'text-indigo-700' : 'text-gray-800'}">
                            {jadwal?.[w.key] ?? "--:--"}
                        </span>
                    </li>
                {/each}
            </ul>
        {/if}

        <div class="text-xs text-gray-400 mt-3">Sumber: api.myquran.com</div>
    </div>
</div>

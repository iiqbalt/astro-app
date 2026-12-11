<script>
    import axios from 'axios';
    import moment from 'moment';

    let jadwal = $state({});
    let lokasi = $state("");
    let daerah = $state("");
    let loading = $state(true);
    let error = $state(false);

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

    function loadJadwal() {
        const tanggal = moment().format("YYYY/MM/D");

        axios.get("https://api.myquran.com/v2/sholat/jadwal/1624/" + tanggal).then((res) => {
            jadwal = res.data.data.jadwal;
            lokasi = res.data.data.lokasi;
            daerah = res.data.data.daerah;
        }).catch((err) => {
            console.error("err", err);
            error = true;
        }).finally(() => {
            loading = false;
        });
    }

    $effect(() => {
        loadJadwal();
    });
</script>

<div class="card">
    <div class="card-body">
        <div class="mb-3">
            <div class="text-sm font-semibold text-gray-900">{jadwal?.tanggal ?? "Memuat jadwal..."}</div>
            {#if lokasi}
                <div class="text-xs text-gray-500">{lokasi}, {daerah}</div>
            {/if}
        </div>

        {#if error}
            <div class="text-sm text-rose-600">Gagal memuat jadwal sholat. Coba muat ulang halaman.</div>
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

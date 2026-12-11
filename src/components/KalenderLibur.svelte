<script>
    // Catatan: sengaja tanpa <style> komponen. CSS scoped komponen yang dirender lazy
    // tidak ikut termuat di build produksi, jadi semua style memakai kelas Tailwind.
    import { onMount, untrack } from "svelte";
    import {
        BULAN, HARI_SINGKAT, buildMonthGrid, daysBetween, fetchLibur,
        formatTanggal, parseKey, todayKey, toKey, weekdayOf,
    } from "../lib/libur.js";

    const KEY_VIEW = "libur:view";
    const KEY_CACHE = "libur:data:";
    const CACHE_TTL = 7 * 24 * 60 * 60 * 1000; // data libur jarang berubah

    const today = todayKey();
    const todayInfo = parseKey(today);

    let view = $state("kalender"); // "kalender" | "list"
    let cursor = $state({ year: todayInfo.year, month: todayInfo.month });
    let selected = $state(today);
    // year -> { status: "loading" | "ok" | "empty" | "error", items: [] }
    let data = $state({});

    // ---------- storage (aman kalau diblokir) ----------
    function storageGet(key) {
        try { return JSON.parse(localStorage.getItem(key)); } catch { return null; }
    }
    function storageSet(key, value) {
        try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* abaikan */ }
    }

    // ---------- data ----------
    async function ensureYear(year) {
        if (data[year] && data[year].status !== "error") return;

        const cached = storageGet(KEY_CACHE + year);
        if (cached && Date.now() - cached.ts < CACHE_TTL && Array.isArray(cached.items) && cached.items.length > 0) {
            data[year] = { status: "ok", items: cached.items };
            return;
        }

        data[year] = { status: "loading", items: [] };
        try {
            const items = await fetchLibur(year);
            data[year] = { status: items.length > 0 ? "ok" : "empty", items };
            if (items.length > 0) storageSet(KEY_CACHE + year, { ts: Date.now(), items });
        } catch (err) {
            console.error("err", err);
            data[year] = { status: "error", items: [] };
        }
    }

    let yearData = $derived(data[cursor.year]);
    let byDate = $derived(new Map((yearData?.items ?? []).map((i) => [i.date, i])));
    let monthPrefix = $derived(`${cursor.year}-${String(cursor.month + 1).padStart(2, "0")}-`);
    let monthItems = $derived((yearData?.items ?? []).filter((i) => i.date.startsWith(monthPrefix)));
    let cells = $derived(buildMonthGrid(cursor.year, cursor.month));
    let selectedItem = $derived(data[parseKey(selected).year]?.items.find((i) => i.date === selected));

    // Libur terdekat (hari ini atau setelahnya) dari data tahun berjalan
    let nextHoliday = $derived(
        (data[todayInfo.year]?.items ?? []).find((i) => i.date >= today) ?? null
    );

    // Pengelompokan per bulan untuk tampilan list
    let grouped = $derived.by(() => {
        const groups = [];
        for (const item of yearData?.items ?? []) {
            const month = parseKey(item.date).month;
            let g = groups.find((x) => x.month === month);
            if (!g) groups.push((g = { month, items: [] }));
            g.items.push(item);
        }
        return groups;
    });

    // ---------- navigasi ----------
    function gantiBulan(delta) {
        let m = cursor.month + delta, y = cursor.year;
        if (m < 0) { m = 11; y--; }
        if (m > 11) { m = 0; y++; }
        cursor = { year: y, month: m };
    }

    function gantiTahun(delta) {
        cursor = { ...cursor, year: cursor.year + delta };
    }

    function keHariIni() {
        cursor = { year: todayInfo.year, month: todayInfo.month };
        selected = today;
    }

    function setView(v) {
        view = v;
        storageSet(KEY_VIEW, v);
    }

    function relatif(date) {
        const n = daysBetween(today, date);
        if (n === 0) return "Hari ini";
        if (n === 1) return "Besok";
        return n > 0 ? `${n} hari lagi` : "Sudah lewat";
    }

    const cuti = (item) => item?.type === "cuti";

    // ---------- lifecycle ----------
    onMount(() => {
        const saved = storageGet(KEY_VIEW);
        if (saved === "kalender" || saved === "list") view = saved;
        ensureYear(todayInfo.year);
    });

    $effect(() => {
        const year = cursor.year;
        untrack(() => ensureYear(year));
    });
</script>

<div class="mx-auto max-w-4xl flex flex-col gap-3">
    <!-- Libur terdekat -->
    {#if nextHoliday}
        <div class="rounded-xl bg-indigo-600 px-4 py-3 text-white shadow-sm">
            <div class="text-xs text-indigo-100">
                {nextHoliday.date === today ? "Hari ini libur" : "Libur berikutnya"}
            </div>
            <div class="font-semibold leading-snug">{nextHoliday.name}</div>
            <div class="text-sm text-indigo-100">
                {formatTanggal(nextHoliday.date)} · {relatif(nextHoliday.date)}
            </div>
        </div>
    {/if}

    <div class="card">
        <div class="card-body">
            <!-- Pilih tampilan -->
            <div class="mb-4 grid grid-cols-2 gap-1 rounded-xl bg-gray-100 p-1" role="group" aria-label="Pilih tampilan">
                <button
                    type="button"
                    aria-pressed={view === "kalender"}
                    onclick={() => setView("kalender")}
                    class="min-h-11 rounded-lg text-sm font-medium transition-colors
                        {view === 'kalender' ? 'bg-white text-indigo-700 shadow-sm' : 'text-gray-600'}"
                >
                    🗓️ Kalender
                </button>
                <button
                    type="button"
                    aria-pressed={view === "list"}
                    onclick={() => setView("list")}
                    class="min-h-11 rounded-lg text-sm font-medium transition-colors
                        {view === 'list' ? 'bg-white text-indigo-700 shadow-sm' : 'text-gray-600'}"
                >
                    📋 List
                </button>
            </div>

            <!-- Navigasi -->
            {#if view === "kalender"}
                <div class="mb-3 flex items-center justify-between gap-2">
                    <button type="button" onclick={() => gantiBulan(-1)} aria-label="Bulan sebelumnya"
                        class="btn btn-default btn-sm min-h-11 min-w-11">‹</button>
                    <div class="text-center">
                        <div class="text-base font-semibold text-gray-900 md:text-lg" aria-live="polite">
                            {BULAN[cursor.month]} {cursor.year}
                        </div>
                        {#if cursor.year !== todayInfo.year || cursor.month !== todayInfo.month}
                            <button type="button" onclick={keHariIni} class="text-xs text-indigo-600 underline">Ke hari ini</button>
                        {/if}
                    </div>
                    <button type="button" onclick={() => gantiBulan(1)} aria-label="Bulan berikutnya"
                        class="btn btn-default btn-sm min-h-11 min-w-11">›</button>
                </div>
            {:else}
                <div class="mb-3 flex items-center justify-between gap-2">
                    <button type="button" onclick={() => gantiTahun(-1)} aria-label="Tahun sebelumnya"
                        class="btn btn-default btn-sm min-h-11 min-w-11">‹</button>
                    <div class="text-base font-semibold text-gray-900 md:text-lg" aria-live="polite">
                        Libur tahun {cursor.year}
                    </div>
                    <button type="button" onclick={() => gantiTahun(1)} aria-label="Tahun berikutnya"
                        class="btn btn-default btn-sm min-h-11 min-w-11">›</button>
                </div>
            {/if}

            <!-- Status data -->
            {#if yearData?.status === "loading"}
                <div class="mb-3 text-sm text-gray-500" role="status">Memuat data libur {cursor.year}...</div>
            {:else if yearData?.status === "error"}
                <div class="mb-3 rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-700">
                    Gagal memuat data libur {cursor.year}.
                    <button type="button" class="underline" onclick={() => ensureYear(cursor.year)}>Coba lagi</button>
                </div>
            {:else if yearData?.status === "empty"}
                <div class="mb-3 rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-800">
                    Data libur tahun {cursor.year} belum dirilis oleh sumber data.
                </div>
            {/if}

            {#if view === "kalender"}
                <!-- Kalender -->
                <div class="grid grid-cols-7 gap-1 text-center" role="grid" aria-label="Kalender {BULAN[cursor.month]} {cursor.year}">
                    {#each HARI_SINGKAT as nama, i}
                        <div role="columnheader" class="py-1 text-xs font-semibold md:px-2 md:text-left {i === 0 ? 'text-rose-600' : 'text-gray-500'}">{nama}</div>
                    {/each}

                    {#each cells as day, i}
                        {#if day === null}
                            <div role="gridcell" aria-hidden="true"></div>
                        {:else}
                            {@const key = toKey(cursor.year, cursor.month, day)}
                            {@const item = byDate.get(key)}
                            {@const isToday = key === today}
                            {@const isSelected = key === selected}
                            <button
                                type="button"
                                role="gridcell"
                                aria-selected={isSelected}
                                aria-label="{formatTanggal(key)}{item ? ', ' + item.name + (cuti(item) ? ' (cuti bersama)' : '') : ''}{isToday ? ', hari ini' : ''}"
                                onclick={() => (selected = key)}
                                class="flex aspect-square flex-col items-center justify-center rounded-lg border text-sm md:aspect-auto md:min-h-24 md:items-start md:justify-start md:p-2 md:text-left
                                    {isSelected ? 'border-indigo-500 ring-1 ring-indigo-500' : 'border-transparent md:border-gray-100'}
                                    {item ? (cuti(item) ? 'bg-amber-50' : 'bg-rose-50') : 'active:bg-gray-100 md:hover:bg-gray-50'}"
                            >
                                <span
                                    class="flex h-7 w-7 items-center justify-center rounded-full font-medium
                                        {isToday
                                        ? 'bg-indigo-600 text-white'
                                        : item
                                            ? (cuti(item) ? 'text-amber-700' : 'text-rose-600') + ' font-bold'
                                            : i % 7 === 0 ? 'text-rose-500' : 'text-gray-800'}"
                                >{day}</span>

                                {#if item}
                                    <!-- mobile: titik penanda; desktop: nama libur -->
                                    <span class="mt-0.5 h-1.5 w-1.5 rounded-full md:hidden {cuti(item) ? 'bg-amber-500' : 'bg-rose-500'}"></span>
                                    <span class="mt-1 hidden text-[11px] leading-tight md:line-clamp-2 {cuti(item) ? 'text-amber-800' : 'text-rose-700'}">{item.name}</span>
                                {/if}
                            </button>
                        {/if}
                    {/each}
                </div>

                <!-- Legenda -->
                <div class="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-gray-600">
                    <span class="flex items-center gap-1.5"><span class="h-2.5 w-2.5 rounded-full bg-rose-500"></span>Libur nasional</span>
                    <span class="flex items-center gap-1.5"><span class="h-2.5 w-2.5 rounded-full bg-amber-500"></span>Cuti bersama</span>
                    <span class="flex items-center gap-1.5"><span class="h-2.5 w-2.5 rounded-full bg-indigo-600"></span>Hari ini</span>
                </div>

                <!-- Detail tanggal terpilih -->
                <div class="mt-4 rounded-xl border border-gray-100 bg-gray-50 px-4 py-3" role="status">
                    <div class="text-xs text-gray-500">{formatTanggal(selected)}</div>
                    {#if selectedItem}
                        <div class="mt-0.5 font-semibold text-gray-900">{selectedItem.name}</div>
                        <span class="mt-1 inline-block rounded-full px-2.5 py-0.5 text-xs font-medium
                            {cuti(selectedItem) ? 'bg-amber-100 text-amber-800' : 'bg-rose-100 text-rose-700'}">
                            {cuti(selectedItem) ? "Cuti bersama" : "Libur nasional"}
                        </span>
                    {:else}
                        <div class="mt-0.5 text-sm text-gray-600">
                            {weekdayOf(selected) === 0 ? "Hari Minggu" : "Tidak ada libur nasional"}
                        </div>
                    {/if}
                </div>

                <!-- Libur bulan ini -->
                {#if monthItems.length > 0}
                    <div class="mt-4">
                        <div class="mb-2 text-sm font-semibold text-gray-900">Libur bulan {BULAN[cursor.month]}</div>
                        <ul class="flex flex-col gap-2">
                            {#each monthItems as item (item.date)}
                                <li>
                                    <button
                                        type="button"
                                        onclick={() => (selected = item.date)}
                                        class="flex w-full min-h-11 items-center gap-3 rounded-lg border px-3 py-2 text-left
                                            {item.date === selected ? 'border-indigo-500 bg-indigo-50' : 'border-gray-100 bg-white active:bg-gray-50'}"
                                    >
                                        <span class="h-2.5 w-2.5 shrink-0 rounded-full {cuti(item) ? 'bg-amber-500' : 'bg-rose-500'}"></span>
                                        <span class="w-9 shrink-0 text-sm font-semibold tabular-nums text-gray-900">{parseKey(item.date).day}</span>
                                        <span class="min-w-0 flex-1 text-sm text-gray-800">{item.name}</span>
                                    </button>
                                </li>
                            {/each}
                        </ul>
                    </div>
                {/if}
            {:else}
                <!-- List sepanjang tahun -->
                {#if grouped.length === 0 && yearData?.status !== "loading"}
                    <div class="py-6 text-center text-sm text-gray-500">Tidak ada data libur untuk ditampilkan.</div>
                {/if}

                <div class="flex flex-col gap-5">
                    {#each grouped as group (group.month)}
                        <section>
                            <h3 class="mb-2 text-sm font-semibold uppercase tracking-wide text-gray-500">{BULAN[group.month]}</h3>
                            <ul class="flex flex-col gap-2">
                                {#each group.items as item (item.date)}
                                    {@const lewat = item.date < today}
                                    {@const berikutnya = nextHoliday?.date === item.date}
                                    <li
                                        class="flex items-center gap-3 rounded-xl border px-3 py-3
                                            {berikutnya ? 'border-indigo-500 bg-indigo-50 ring-1 ring-indigo-500' : 'border-gray-100 bg-white'}
                                            {lewat ? 'opacity-60' : ''}"
                                    >
                                        <div class="flex w-12 shrink-0 flex-col items-center rounded-lg py-1
                                            {cuti(item) ? 'bg-amber-100 text-amber-800' : 'bg-rose-100 text-rose-700'}">
                                            <span class="text-lg font-bold leading-tight tabular-nums">{parseKey(item.date).day}</span>
                                            <span class="text-[10px] font-medium uppercase">{HARI_SINGKAT[weekdayOf(item.date)]}</span>
                                        </div>
                                        <div class="min-w-0 flex-1">
                                            <div class="text-sm font-semibold leading-snug text-gray-900">{item.name}</div>
                                            <div class="mt-0.5 text-xs text-gray-500">
                                                {cuti(item) ? "Cuti bersama" : "Libur nasional"}
                                            </div>
                                        </div>
                                        <div class="shrink-0 text-right text-xs {berikutnya ? 'font-semibold text-indigo-700' : 'text-gray-500'}">
                                            {cursor.year === todayInfo.year ? relatif(item.date) : ""}
                                        </div>
                                    </li>
                                {/each}
                            </ul>
                        </section>
                    {/each}
                </div>
            {/if}

            <div class="mt-4 text-xs text-gray-400">
                Sumber: api-harilibur.vercel.app &amp; dayoffapi.vercel.app. Tanggal dapat berubah mengikuti keputusan pemerintah
                (mis. penetapan 1 Syawal dan 10 Zulhijah).
            </div>
        </div>
    </div>
</div>

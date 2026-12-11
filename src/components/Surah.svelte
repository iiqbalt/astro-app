<script>
    import axios from "axios";

    let ayat = $state({});
    let surahInfo = $state({});
    let loading = $state(false);

    function getRandomAyat() {
        const randomSurah = Math.floor(Math.random() * 114) + 1;
        loading = true;

        axios
            .get(`https://api.alquran.cloud/v1/surah/${randomSurah}`)
            .then((res) => {
                const surah = res.data.data;
                const randomAyatIndex = Math.floor(Math.random() * surah.ayahs.length);
                ayat = surah.ayahs[randomAyatIndex];
                surahInfo = {
                    number: surah.number,
                    name: surah.englishName,
                    translation: surah.englishNameTranslation,
                };
            })
            .catch((err) => {
                console.error("Gagal mengambil ayat:", err);
            })
            .finally(() => {
                loading = false;
            });
    }

    $effect(() => {
        getRandomAyat();
    });
</script>

<div class="card card-body">
    <div class="font-bold text-lg md:text-2xl mb-3">Potongan Ayat Random Hari Ini</div>
    {#if ayat.text}
        <div class="text-right text-2xl md:text-3xl leading-loose mb-3" dir="rtl" lang="ar" class:opacity-50={loading}>{ayat.text}</div>
        <div class="text-gray-700">
            <span class="font-semibold">{surahInfo.name}</span> - Ayat {ayat.numberInSurah}
        </div>
    {:else}
        <div class="text-gray-500">Sedang memuat...</div>
    {/if}
    <div>
        <button type="button" class="btn btn-default btn-sm mt-4 min-h-11" onclick={getRandomAyat} disabled={loading}>
            🔄 {loading ? "Memuat..." : "Ayat lain"}
        </button>
    </div>
</div>

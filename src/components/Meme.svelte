<script>
    import axios from "axios";
    import InfiniteSentinel from "./InfiniteSentinel.svelte";

    const BATCH = 10;
    // Bergantian antar subreddit supaya meme tidak cepat habis dan lebih bervariasi
    const SUBREDDITS = ["memes", "dankmemes", "wholesomememes", "ProgrammerHumor", "me_irl"];
    let subIndex = 0;

    let memes = $state([]);
    let loading = $state(false);
    let error = $state(false);
    let habis = $state(false);
    let emptyStreak = 0;

    async function loadMore() {
        loading = true;
        error = false;
        habis = false;
        try {
            const sub = SUBREDDITS[subIndex++ % SUBREDDITS.length];
            const res = await axios.get(`https://meme-api.com/gimme/${sub}/${BATCH}`);
            const seen = new Set(memes.map((m) => m.url));
            const baru = (res.data.memes ?? []).filter(
                (m) => m.url && !m.nsfw && !m.spoiler && !seen.has(m.url)
            );
            memes = [...memes, ...baru];

            // Hentikan kalau beberapa kali berturut-turut tidak ada meme baru
            emptyStreak = baru.length === 0 ? emptyStreak + 1 : 0;
            if (emptyStreak >= 3) habis = true;
        } catch (err) {
            console.error("err", err);
            error = true;
        } finally {
            loading = false;
        }
    }
</script>

<div class="mx-auto max-w-xl flex flex-col gap-4">
    {#each memes as meme (meme.url)}
        <article class="card overflow-hidden">
            <div class="px-4 pt-4">
                <h2 class="font-bold text-base md:text-lg">{meme.title}</h2>
                <div class="text-xs text-gray-500 mt-1">r/{meme.subreddit} · 👍 {meme.ups}</div>
            </div>
            <img
                src={meme.url}
                alt={meme.title}
                loading="lazy"
                class="mt-3 w-full h-auto min-h-64 max-h-[80vh] object-contain bg-gray-100"
            />
        </article>
    {/each}

    {#if loading}
        <div class="py-4 text-center text-sm text-gray-500" role="status">😂 Memuat meme lagi...</div>
    {/if}

    {#if error}
        <div class="py-4 text-center text-sm text-rose-600">
            Gagal memuat meme.
            <button type="button" class="btn btn-default btn-sm ml-2" onclick={loadMore}>Coba lagi</button>
        </div>
    {/if}

    {#if habis}
        <div class="py-4 text-center text-sm text-gray-500">
            Meme baru sedang habis.
            <button type="button" class="btn btn-default btn-sm ml-2" onclick={() => { emptyStreak = 0; loadMore(); }}>Muat lagi</button>
        </div>
    {/if}

    <InfiniteSentinel onload={loadMore} {loading} disabled={error || habis} />
</div>

<script>
    import axios from "axios";
    import InfiniteSentinel from "./InfiniteSentinel.svelte";

    const BATCH = 8;

    let cats = $state([]);
    let loading = $state(false);
    let error = $state(false);

    async function loadMore() {
        loading = true;
        error = false;
        try {
            const res = await axios.get(`https://api.thecatapi.com/v1/images/search?limit=${BATCH}`);
            const seen = new Set(cats.map((c) => c.id));
            cats = [...cats, ...res.data.filter((c) => !seen.has(c.id))];
        } catch (err) {
            console.error("err", err);
            error = true;
        } finally {
            loading = false;
        }
    }
</script>

<div class="mx-auto max-w-xl flex flex-col gap-4">
    {#each cats as cat (cat.id)}
        <div class="card overflow-hidden">
            <img
                src={cat.url}
                alt="Kucing"
                loading="lazy"
                width={cat.width}
                height={cat.height}
                class="w-full h-auto max-h-[80vh] object-cover bg-gray-100"
                style="aspect-ratio: {cat.width} / {cat.height};"
            />
        </div>
    {/each}

    {#if loading}
        <div class="py-4 text-center text-sm text-gray-500" role="status">🐱 Memuat kucing lagi...</div>
    {/if}

    {#if error}
        <div class="py-4 text-center text-sm text-rose-600">
            Gagal memuat gambar.
            <button type="button" class="btn btn-default btn-sm ml-2" onclick={loadMore}>Coba lagi</button>
        </div>
    {/if}

    <InfiniteSentinel onload={loadMore} {loading} disabled={error} />
</div>

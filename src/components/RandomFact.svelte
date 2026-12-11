<script>
    import axios from "axios";

    let fact = $state({});
    let loading = $state(false);

    function getFact() {
        loading = true;
        axios
            .get("https://uselessfacts.jsph.pl/api/v2/facts/random?language=en")
            .then((res) => {
                fact = res.data
            })
            .catch((err) => {
                console.log("err", err);
            })
            .finally(() => {
                loading = false;
            });
    }

    $effect(() => {
        getFact();
    });
</script>

<div class="card">
    <div class="card-body">
        <div class="font-bold text-lg md:text-2xl" class:opacity-50={loading}>{fact?.text}</div>
        <a href="{fact?.source_url}" target="_blank" rel="noopener" class="block font-normal text-sm text-gray-400 mt-2 break-all">{fact?.source_url}</a>
        <button type="button" class="btn btn-default btn-sm mt-4 min-h-11" onclick={getFact} disabled={loading}>
            🔄 {loading ? "Memuat..." : "Fakta lain"}
        </button>
    </div>
</div>

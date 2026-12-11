<script>
    import axios from "axios";
    let quote = $state({});
    let loading = $state(false);

    function getQuote() {
        loading = true;
        axios
        .get("/api/quote")
        .then((res) => {
            quote = res.data;
        })
        .catch((err) => {
            console.error("err", err);
        })
        .finally(() => {
            loading = false;
        });
    }

    $effect(() => {
        getQuote();
    });
</script>

<div class="card">
    <div class="card-body">
        <div class="font-bold text-lg md:text-2xl" class:opacity-50={loading}>{quote?.content}</div>
        <div class="font-normal text-sm text-gray-400 mt-2">{quote?.author}</div>
        <button type="button" class="btn btn-default btn-sm mt-4 min-h-11" onclick={getQuote} disabled={loading}>
            🔄 {loading ? "Memuat..." : "Quote lain"}
        </button>
    </div>
</div>

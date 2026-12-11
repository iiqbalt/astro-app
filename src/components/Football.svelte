<script>
    import axios from "axios";

    let matches = $state([]);

    function getSerieAHariIni() {
        const today = new Date().toISOString().split("T")[0];

        axios
            .get("https://v3.football.api-sports.io/fixtures", {
                headers: {
                    "x-apisports-key": "b879da1c3dc72b7875a43c471aa505c5",
                },
                params: {
                    date: today,
                },
            })
            .then((res) => {
                console.log("res Serie A:", res.data);
                const serieA = res.data.response.filter(
                    (item) => item.league.id === 71 || item.league.id === 72
                );
                matches = serieA;
            })
            .catch((err) => {
                console.log("err", err);
            });
    }

    $effect(() => {
        getSerieAHariIni();
    });
</script>

<div class="card">
    <div class="card-body">
        <div class="font-bold text-lg md:text-2xl mb-3">Jadwal Liga Serie A dan B Hari Ini</div>

        {#if matches.length > 0}
            <div class="grid gap-3 lg:grid-cols-2">
                {#each matches as match}
                    <div class="border border-gray-100 p-3 rounded-xl shadow-sm">
                        <div class="flex items-center gap-2">
                            <img src={match.league.logo} alt="" class="w-5 h-5 object-contain" />
                            <span class="text-sm font-semibold text-gray-700">{match.league.name}</span>
                        </div>

                        <div class="mt-3 grid grid-cols-[1fr_auto_1fr] items-center gap-2">
                            <div class="flex flex-col items-center gap-1 text-center min-w-0">
                                <img src={match.teams.home.logo} alt="" class="w-9 h-9 object-contain" />
                                <span class="text-xs md:text-sm font-medium wrap-break-word">{match.teams.home.name}</span>
                            </div>

                            <div class="font-bold text-xl tabular-nums">
                                {match.goals.home ?? "-"} - {match.goals.away ?? "-"}
                            </div>

                            <div class="flex flex-col items-center gap-1 text-center min-w-0">
                                <img src={match.teams.away.logo} alt="" class="w-9 h-9 object-contain" />
                                <span class="text-xs md:text-sm font-medium wrap-break-word">{match.teams.away.name}</span>
                            </div>
                        </div>

                        <div class="text-xs text-gray-500 mt-3 text-center">
                            {match.fixture.status.long} — {match.fixture.venue?.name ?? "Venue TBD"}
                        </div>
                    </div>
                {/each}
            </div>
        {:else}
            <div class="text-sm text-gray-500">Tidak ada pertandingan Serie A dan B hari ini</div>
        {/if}
    </div>
</div>

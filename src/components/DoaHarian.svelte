<script>
    import axios from "axios";

    let doa = $state({});
    let loading = $state(false);
    let daftar = [];

    function pilihAcak() {
        if (daftar.length === 0) return;
        let next;
        do {
            next = daftar[Math.floor(Math.random() * daftar.length)];
        } while (daftar.length > 1 && next === doa);
        doa = next;
    }

    function getDoaHarian() {
        // Daftar doa cukup diambil sekali, tombol berikutnya memilih acak dari daftar yang ada
        if (daftar.length > 0) {
            pilihAcak();
            return;
        }

        loading = true;
        axios
            .get("https://open-api.my.id/api/doa")
            .then((res) => {
                daftar = res.data;
                pilihAcak();
            })
            .catch((err) => {
                console.log("err", err);
            })
            .finally(() => {
                loading = false;
            });
    }

    $effect(() => {
        getDoaHarian();
    });
</script>

<div class="card">
    <div class="card-body">
        <div class="font-bold text-lg md:text-2xl mb-4">Ini adalah bacaan doa harian kamu, mohon dihafalkan yaa</div>
        <div class="text-base md:text-xl font-semibold text-gray-900">{doa?.judul}</div>
        <div class="text-2xl md:text-3xl leading-loose text-right my-3" dir="rtl" lang="ar">{doa?.arab}</div>
        <div class="text-sm md:text-base text-gray-700">Artinya : {doa?.terjemah}</div>
        <button type="button" class="btn btn-default btn-sm mt-4 min-h-11" onclick={getDoaHarian} disabled={loading}>
            🔄 {loading ? "Memuat..." : "Doa lain"}
        </button>
    </div>
</div>

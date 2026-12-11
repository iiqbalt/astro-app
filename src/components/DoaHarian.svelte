<script>
    import axios from "axios";

    let doa = $state({});

    function getDoaHarian() {
        axios
            .get("https://open-api.my.id/api/doa")
            .then((res) => {
                console.log("res doa harian", res);
                const randomIndex = Math.floor(Math.random() * res.data.length);
                doa = res.data[randomIndex];
            })
            .catch((err) => {
                console.log("err", err);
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
    </div>
</div>

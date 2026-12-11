<script>
    import { untrack } from "svelte";

    // Taruh di akhir daftar. Memanggil `onload` saat bagian ini terlihat di layar
    // (dengan jarak antisipasi), selama tidak sedang loading / dinonaktifkan.
    let { onload, loading = false, disabled = false, margin = "400px" } = $props();

    let el = $state();

    // Observer dibuat ulang setiap `loading`/`disabled` berubah. Callback pertama observer
    // dihitung setelah layout terbaru, jadi tidak memakai status "terlihat" yang basi
    // (penyebab batch berikutnya langsung dimuat sebelum konten baru sempat mendorong
    // sentinel keluar dari layar). Kalau setelah selesai loading sentinel masih terlihat,
    // batch berikutnya langsung dimuat.
    $effect(() => {
        if (!el || loading || disabled) return;

        const observer = new IntersectionObserver(
            ([entry]) => {
                if (entry.isIntersecting) untrack(() => onload());
            },
            { rootMargin: margin }
        );
        observer.observe(el);
        return () => observer.disconnect();
    });
</script>

<div bind:this={el} class="h-px" aria-hidden="true"></div>

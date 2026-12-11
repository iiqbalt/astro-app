<script>
  import JadwalSholat from "./JadwalSholat.svelte";
  import Quotes from "./Quotes.svelte";
  import RandomFact from "./RandomFact.svelte";
  import Cat from "./Cat.svelte";
  import DoaHarian from "./DoaHarian.svelte";
  import Football from "./Football.svelte";
  import Surah from "./Surah.svelte";
  import Meme from "./Meme.svelte";
  import Spinner from "./Spinner.svelte";
  import KalenderLibur from "./KalenderLibur.svelte";

  let activeTab = $state("sholat");
  let moreOpen = $state(false);

  const tabs = [
    { id: "sholat", label: "Jadwal Sholat", short: "Sholat", icon: "🕌", primary: true },
    { id: "al-quran", label: "Ayat Al-quran", short: "Al-Quran", icon: "📖", primary: true },
    { id: "doa", label: "Doa Harian", short: "Doa", icon: "🤲", primary: true },
    { id: "libur", label: "Kalender Libur", short: "Libur", icon: "🗓️" },
    { id: "quotes", label: "Quotes & Facts", short: "Quotes", icon: "💭" },
    { id: "cat", label: "Cat", short: "Cat", icon: "🐱" },
    { id: "football", label: "Football", short: "Football", icon: "⚽" },
    { id: "meme", label: "Meme", short: "Meme", icon: "😂" },
    { id: "spinner", label: "Spinner", short: "Spinner", icon: "🎯" },
  ];

  const primaryTabs = tabs.filter((t) => t.primary);
  const moreTabs = tabs.filter((t) => !t.primary);

  let activeTabInfo = $derived(tabs.find((t) => t.id === activeTab));
  let moreActive = $derived(moreTabs.some((t) => t.id === activeTab));

  function setTab(tabId) {
    activeTab = tabId;
    moreOpen = false;
    if (typeof window !== "undefined") window.scrollTo({ top: 0 });
  }
</script>

<div class="min-h-screen">
  <!-- Header (mobile: judul halaman aktif, desktop: judul + tab) -->
  <header class="sticky top-0 z-30 bg-indigo-600 text-white shadow-md pt-[env(safe-area-inset-top)]">
    <div class="px-4 h-14 flex items-center gap-2">
      <span class="text-xl" aria-hidden="true">{activeTabInfo?.icon}</span>
      <h1 class="text-base font-semibold truncate">{activeTabInfo?.label}</h1>
    </div>

    <!-- Tab bar: hanya desktop -->
    <nav class="hidden md:flex overflow-x-auto px-4 gap-1 bg-indigo-700/60" aria-label="Menu utama">
      {#each tabs as tab}
        <button
          onclick={() => setTab(tab.id)}
          aria-current={activeTab === tab.id ? "page" : undefined}
          class="shrink-0 flex items-center gap-2 px-4 py-3 text-sm font-medium whitespace-nowrap border-b-2 transition-colors
            {activeTab === tab.id
            ? 'border-white text-white'
            : 'border-transparent text-indigo-200 hover:text-white hover:bg-indigo-600/60'}"
        >
          <span class="text-lg" aria-hidden="true">{tab.icon}</span>
          <span>{tab.label}</span>
        </button>
      {/each}
    </nav>
  </header>

  <!-- Konten -->
  <section class="p-3 md:p-6">
    {#key activeTab}
      <div class="tab-content">
        {#if activeTab === "sholat"}
          <JadwalSholat />
        {:else if activeTab === "libur"}
          <KalenderLibur />
        {:else if activeTab === "quotes"}
          <div class="grid gap-3 md:grid-cols-2">
            <Quotes />
            <RandomFact />
          </div>
        {:else if activeTab === "cat"}
          <Cat />
        {:else if activeTab === "doa"}
          <DoaHarian />
        {:else if activeTab === "football"}
          <Football />
        {:else if activeTab === "al-quran"}
          <Surah />
        {:else if activeTab === "meme"}
          <Meme />
        {:else if activeTab === "spinner"}
          <Spinner />
        {/if}
      </div>
    {/key}
  </section>

  <!-- Bottom navigation: hanya mobile -->
  <nav
    class="md:hidden fixed bottom-0 inset-x-0 z-40 bg-white border-t border-gray-200 shadow-[0_-2px_8px_rgba(0,0,0,0.06)] pb-[env(safe-area-inset-bottom)]"
    aria-label="Menu utama"
  >
    <div class="grid grid-cols-4">
      {#each primaryTabs as tab}
        <button
          onclick={() => setTab(tab.id)}
          aria-current={activeTab === tab.id ? "page" : undefined}
          class="flex flex-col items-center justify-center gap-0.5 min-h-14 py-2 text-[11px] font-medium transition-colors
            {activeTab === tab.id ? 'text-indigo-600' : 'text-gray-500 active:bg-gray-100'}"
        >
          <span class="text-xl leading-none" aria-hidden="true">{tab.icon}</span>
          <span>{tab.short}</span>
        </button>
      {/each}
      <button
        onclick={() => (moreOpen = !moreOpen)}
        aria-expanded={moreOpen}
        aria-haspopup="dialog"
        class="flex flex-col items-center justify-center gap-0.5 min-h-14 py-2 text-[11px] font-medium transition-colors
          {moreActive || moreOpen ? 'text-indigo-600' : 'text-gray-500 active:bg-gray-100'}"
      >
        <span class="text-xl leading-none" aria-hidden="true">☰</span>
        <span>Lainnya</span>
      </button>
    </div>
  </nav>

  <!-- Sheet "Lainnya" -->
  {#if moreOpen}
    <div class="md:hidden fixed inset-0 z-50" role="dialog" aria-modal="true" aria-label="Menu lainnya">
      <button
        class="absolute inset-0 bg-black/40 backdrop"
        aria-label="Tutup menu"
        onclick={() => (moreOpen = false)}
      ></button>
      <div class="sheet absolute bottom-0 inset-x-0 bg-white rounded-t-2xl p-4 pb-[calc(1rem+env(safe-area-inset-bottom))]">
        <div class="mx-auto mb-3 h-1 w-10 rounded-full bg-gray-300"></div>
        <div class="grid grid-cols-3 gap-3">
          {#each moreTabs as tab}
            <button
              onclick={() => setTab(tab.id)}
              class="flex flex-col items-center justify-center gap-1 min-h-20 rounded-xl border text-xs font-medium
                {activeTab === tab.id
                ? 'border-indigo-500 bg-indigo-50 text-indigo-700'
                : 'border-gray-200 text-gray-700 active:bg-gray-100'}"
            >
              <span class="text-2xl" aria-hidden="true">{tab.icon}</span>
              <span>{tab.label}</span>
            </button>
          {/each}
        </div>
      </div>
    </div>
  {/if}
</div>

<style>
  .tab-content {
    animation: fadeIn 0.25s ease-out;
  }

  .backdrop {
    animation: fade 0.2s ease-out;
  }

  .sheet {
    animation: slideUp 0.25s ease-out;
  }

  @keyframes fadeIn {
    from { opacity: 0; transform: translateY(8px); }
    to { opacity: 1; transform: translateY(0); }
  }

  @keyframes fade {
    from { opacity: 0; }
    to { opacity: 1; }
  }

  @keyframes slideUp {
    from { transform: translateY(100%); }
    to { transform: translateY(0); }
  }

  @media (prefers-reduced-motion: reduce) {
    .tab-content, .backdrop, .sheet { animation: none; }
  }

  nav::-webkit-scrollbar { height: 0; }
</style>

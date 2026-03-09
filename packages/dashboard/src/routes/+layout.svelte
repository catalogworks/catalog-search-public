<script lang="ts">
import "../app.css";
import { page } from "$app/state";
import { refreshIndexes } from "$lib/stores/indexes";
import { refreshKeys } from "$lib/stores/keys";
import { meilisearchReady } from "$lib/stores/meilisearch-ready";
import { ModeWatcher } from "mode-watcher";

import Tunnel from "$lib/components/Tunnel.svelte";

import Footer from "$lib/components/Footer.svelte";

import DesktopNavbar from "$lib/components/Navbar/DesktopNavbar.svelte";
import MobileNavbar from "$lib/components/Navbar/MobileNavbar.svelte";

import { Toaster } from "$lib/components/ui/toast";
import { useCoolmode } from "$lib/hooks/coolmode.svelte";
import { playAudio } from "$lib/services/audio";
import { settings } from "$lib/stores/settings";
import { onMount } from "svelte";

export const csr = true;

const { meiliSearch } = page.data;

let { children } = $props();
const { coolmode } = useCoolmode();

onMount(() => {
  if (sessionStorage.getItem("justLoggedIn")) {
    // clear
    sessionStorage.removeItem("justLoggedIn");
    playAudio("login", 0.2);
  }
});

$effect(() => {
  if (page.data.session && meiliSearch) {
    settings.update((currentSettings) => ({
      ...currentSettings,
      host: meiliSearch.host,
      apiKey: meiliSearch.apiKey,
    }));
    meilisearchReady.set(true); // Signal that credentials are ready
    refreshIndexes();
    refreshKeys();
  }
});
</script>

<ModeWatcher defaultMode={"dark"} />

<svelte:head>
  <title>catalog search admin dashboard</title>
</svelte:head>

{#if coolmode.enabled && page.url.pathname !== "/login"}
  <Tunnel ringCount={8} usePrimaryColor={true} />
{/if}

<div class="flex h-screen flex-col">
  <!-- Mobile navigation -->
  <MobileNavbar />

  <div class="flex flex-1 overflow-hidden">
    <!-- Desktop sidebar -->
    <DesktopNavbar />

    <!-- Main content -->
    <main class="flex-1 overflow-y-auto p-6">
      {@render children?.()}
    </main>
  </div>

  <!-- Footer -->
  <Footer />

  <!-- Toast notifications -->
  <Toaster />
</div>

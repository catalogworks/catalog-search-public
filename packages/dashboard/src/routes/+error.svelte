<script lang="ts">
import { page } from "$app/state";
import Tunnel from "$lib/components/Tunnel.svelte";
import { Button } from "$lib/components/ui/button";
</script>

<svelte:head>
    <meta name="description" content="乁( ⁰͡ Ĺ̯ ⁰͡ ) ㄏ" />
</svelte:head>


<Tunnel ringCount={8} usePrimaryColor={true} />
<div class="flex h-full items-center justify-center p-4">
    <div class="flex flex-col items-center justify-center space-y-4">
        <h1 class="text-3xl font-bold tracking-tight">404</h1>
        <h2 class="font-mono text-xl">乁( ⁰͡ Ĺ̯ ⁰͡ ) ㄏ</h2>
        <p class="text-lg text-gray-500 dark:text-gray-400">
            {page.data.message || "Page not found"}
        </p>
    <Button variant="link" class="text-sm" href="/">
        get out of here
    </Button>
    </div>
</div>


<script lang="ts">
import { page } from "$app/state";
import { Button } from "$lib/components/ui/button";
import { useCoolmode } from "$lib/hooks/coolmode.svelte";
import Frown from "@lucide/svelte/icons/frown";
import Moon from "@lucide/svelte/icons/moon";
import Shell from "@lucide/svelte/icons/shell";
import Sun from "@lucide/svelte/icons/sun";
import { ModeWatcher, mode, toggleMode } from "mode-watcher";

const { coolmode, toggleCoolmode } = useCoolmode();
</script>
  
  <div class="flex space-x-2">
    <Button
      onclick={toggleMode}
      variant="outline"
      size="icon"
      class="mt-2 bg-background/50 p-2"
    >
    <Sun
    class="h-[1.2rem] w-[1.2rem] rotate-0 scale-100 transition-all dark:-rotate-90 dark:scale-0"
  />
  <Moon
    class="absolute h-[1.2rem] w-[1.2rem] rotate-90 scale-0 transition-all dark:rotate-0 dark:scale-100"
  />
      <span class="sr-only">Toggle theme</span>
    </Button>
  
    {#if page.url.pathname !== "/login"}
      <Button
        onclick={toggleCoolmode}
        variant="outline"
        size="icon"
        class="mt-2 bg-background/50 p-2"
      >
        <Frown
          class="h-[1.2rem] w-[1.2rem] transition-all {coolmode.enabled
            ? '-rotate-90 scale-0'
            : 'rotate-0 scale-100'}"
        />
        <Shell
          class="absolute h-[1.2rem] w-[1.2rem] transition-all {coolmode.enabled
            ? 'rotate-0 scale-100'
            : 'rotate-90 scale-0'}"
        />
        <span class="sr-only">Toggle cool mode</span>
      </Button>
    {/if}
  </div>
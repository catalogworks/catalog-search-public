<script lang="ts">
import { version } from "$app/environment";
import { page } from "$app/stores";
import Logo from "$lib/components/Logo.svelte";
import { Separator } from "$lib/components/ui/separator";
import NavLinks from "./NavLinks.svelte";
import ThemeToggle from "./ThemeToggle.svelte";
import UserInfo from "./UserInfo.svelte";
</script>
  
  <aside
    class="hidden h-full w-64 max-w-[160px] flex-col overflow-y-auto border-r lg:block"
  >
    <header class="border-b p-4 text-left">
      <Logo text="CatalogSearch" variant="square" />
    </header>
  
    {#if $page.data.session}
      <nav class="py-4">
        <NavLinks isMobile={false} />
      </nav>
    {/if}
  
    <div class="flex-grow"></div>
  
    <div class="border-t px-4 py-2">
      <p class="font-mono text-xs tracking-tighter text-muted-foreground/50">version: {version}</p>
      <ThemeToggle />
    </div>
  
    <Separator />
    
    <UserInfo />
  </aside>
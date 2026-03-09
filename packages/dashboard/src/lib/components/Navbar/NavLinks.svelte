<!-- src/lib/components/NavLinks.svelte -->
<script lang="ts">
import { ChartLine, FileText, TestTube } from "@lucide/svelte";
import Key from "@lucide/svelte/icons/key";
import LayoutDashboard from "@lucide/svelte/icons/layout-dashboard";
import Search from "@lucide/svelte/icons/search";
import Settings from "@lucide/svelte/icons/settings";
import TableOfContents from "@lucide/svelte/icons/table-of-contents";

const { isMobile }: { isMobile: boolean } = $props();
</script>
  
  <ul class={isMobile ? "space-y-2" : "space-y-1 px-2"}>
    <li>
      <a
        href="/"
        class={isMobile 
          ? "block rounded-md px-3 py-2 hover:bg-primary/10" 
          : "flex items-center rounded-md px-3 py-2 hover:bg-primary/10"}
      >
        <LayoutDashboard class="mr-2 h-5 w-5" />
        dashboard
      </a>
    </li>
    <li>
      <a
        href="/search"
        class={isMobile 
          ? "block rounded-md px-3 py-2 hover:bg-primary/10" 
          : "flex items-center rounded-md px-3 py-2 hover:bg-primary/10"}
      >
        <Search class="mr-2 h-5 w-5" />
        search
      </a>
    </li>
    <li>
      <a
        href="/indexes"
        class={isMobile 
          ? "block rounded-md px-3 py-2 hover:bg-primary/10" 
          : "flex items-center rounded-md px-3 py-2 hover:bg-primary/10"}
      >
        <TableOfContents class="mr-2 h-5 w-5" />
        indexes
      </a>
    </li>
    <li>
      <a
        href="/logging"
        class={isMobile 
          ? "block rounded-md px-3 py-2 hover:bg-primary/10" 
          : "flex items-center rounded-md px-3 py-2 hover:bg-primary/10"}
      >
        <FileText class="mr-2 h-5 w-5" />
        logging
      </a>
    </li>
    <li>
      <a
        href="/experimental"
        class={isMobile 
          ? "block items-center rounded-md px-3 py-2 hover:bg-primary/10" 
          : "flex items-center rounded-md px-3 py-2 hover:bg-primary/10"}
      >
        <TestTube class="mr-2 h-5 w-5" />
        experimental
      </a>
    </li>
    <li>
      <a
        href="/keys"
        class={isMobile 
          ? "block rounded-md px-3 py-2 hover:bg-primary/10" 
          : "flex items-center rounded-md px-3 py-2 hover:bg-primary/10"}
      >
        <Key class="mr-2 h-5 w-5" />
        API keys
      </a>
    </li>
    <li>
      <a
        href="/settings"
        class={isMobile 
          ? "block rounded-md px-3 py-2 hover:bg-primary/10" 
          : "flex items-center rounded-md px-3 py-2 hover:bg-primary/10"}
      >
        <Settings class="mr-2 h-5 w-5" />
        settings
      </a>
    </li>
    <li>
      <a
        href="/analytics"
        class={isMobile 
          ? "block rounded-md px-3 py-2 hover:bg-primary/10" 
          : "flex items-center rounded-md px-3 py-2 hover:bg-primary/10"}
      >
        <ChartLine class="mr-2 h-5 w-5" />
        analytics
      </a>
    </li>
  </ul>
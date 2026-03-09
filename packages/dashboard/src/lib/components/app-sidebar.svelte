<script lang="ts">
import * as Sidebar from "$lib/components/ui/sidebar/index.js";
import {
  ChartLine,
  FileText,
  Key,
  LayoutDashboard,
  TableOfContents,
  TestTube,
} from "@lucide/svelte";
import Calendar from "@lucide/svelte/icons/calendar";
import House from "@lucide/svelte/icons/house";
import Inbox from "@lucide/svelte/icons/inbox";
import Search from "@lucide/svelte/icons/search";
import Settings from "@lucide/svelte/icons/settings";

// Menu items.
const items = [
  {
    title: "dashboard",
    url: "/",
    icon: LayoutDashboard,
  },
  {
    title: "search",
    url: "/search",
    icon: Search,
  },
  {
    title: "indexes",
    url: "/indexes",
    icon: TableOfContents,
  },
  {
    title: "logging",
    url: "/logging",
    icon: FileText,
  },
  {
    title: "experimental",
    url: "/experimental",
    icon: TestTube,
  },
  {
    title: "API keys",
    url: "/keys",
    icon: Key,
  },
  {
    title: "settings",
    url: "/settings",
    icon: Settings,
  },
  {
    title: "analytics",
    url: "/analytics",
    icon: ChartLine,
  },
];
</script>
    
   <Sidebar.Root variant="floating" collapsible="icon">
    <Sidebar.Content>
     <Sidebar.Group>
      <Sidebar.GroupLabel>catalog search admin</Sidebar.GroupLabel>
      <Sidebar.GroupContent>
       <Sidebar.Menu>
        {#each items as item (item.title)}
         <Sidebar.MenuItem>
          <Sidebar.MenuButton>
           {#snippet child({ props })}
            <a href={item.url} {...props}>
             <item.icon />
             <span>{item.title}</span>
            </a>
           {/snippet}
          </Sidebar.MenuButton>
         </Sidebar.MenuItem>
        {/each}
       </Sidebar.Menu>
      </Sidebar.GroupContent>
     </Sidebar.Group>
    </Sidebar.Content>
   </Sidebar.Root>
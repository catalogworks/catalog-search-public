<script lang="ts">
import Settings from "@lucide/svelte/icons/settings";

import * as Command from "$lib/components/ui/command/index.js";
import {
  ChartLine,
  FileText,
  Key,
  LayoutDashboard,
  Search,
  TableOfContents,
  TestTube,
} from "@lucide/svelte";
import { onMount } from "svelte";

let open = $state(false);

onMount(() => {
  function handleKeydown(e: KeyboardEvent) {
    if (e.key === "j" && (e.metaKey || e.ctrlKey)) {
      e.preventDefault();
      open = !open;
    }
  }

  document.addEventListener("keydown", handleKeydown);
  return () => {
    document.removeEventListener("keydown", handleKeydown);
  };
});
</script>

<p class="text-sm text-muted-foreground">
  Press
  <kbd
    class="pointer-events-none inline-flex h-5 select-none items-center gap-1 rounded border bg-muted px-1.5 font-mono text-[10px] font-medium text-muted-foreground opacity-100"
  >
    <span class="text-xs">⌘</span>J
  </kbd>
</p>
<Command.Dialog bind:open>
  <Command.Input placeholder="Type a command or search..." />
  <Command.List>
    <Command.Empty>No results found.</Command.Empty>
    <Command.Group heading="Navigate">
      <Command.LinkItem href="/">
        <LayoutDashboard />
        <span>Dashboard</span>
        <Command.Shortcut>⌘D</Command.Shortcut>
      </Command.LinkItem>

      <Command.LinkItem href="/search">
        <Search />
        <span>Search</span>
        <Command.Shortcut>⌘S</Command.Shortcut>
      </Command.LinkItem>

      <Command.LinkItem href="/indexes">
        <TableOfContents />
        <span>Indexes</span>
        <Command.Shortcut>⌘I</Command.Shortcut>
      </Command.LinkItem>

      <Command.LinkItem href="/logging">
        <FileText />
        <span>Logging</span>
        <Command.Shortcut>⌘L</Command.Shortcut>
      </Command.LinkItem>

      <Command.LinkItem href="/keys">
        <TestTube />
        <span>Experimental</span>
        <Command.Shortcut>⌘E</Command.Shortcut>
      </Command.LinkItem>

      <Command.LinkItem href="/keys">
        <Key />
        <span>API Keys</span>
        <Command.Shortcut>⌘K</Command.Shortcut>
      </Command.LinkItem>

      <Command.LinkItem href="/settings">
        <Settings />
        <span>Settings</span>
        <Command.Shortcut>⌘X</Command.Shortcut>
      </Command.LinkItem>

      <Command.LinkItem href="/analytics">
        <ChartLine />
        <span>Analytics</span>
        <Command.Shortcut>⌘A</Command.Shortcut>
      </Command.LinkItem>
    </Command.Group>
  </Command.List>
</Command.Dialog>

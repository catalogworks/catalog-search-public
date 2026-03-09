<script lang="ts">
import { version } from "$app/environment";
import { page } from "$app/state";
import Logo from "$lib/components/Logo.svelte";
import { Button } from "$lib/components/ui/button";
import { ScrollArea } from "$lib/components/ui/scroll-area";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "$lib/components/ui/sheet";
import { Menu } from "@lucide/svelte";
import NavLinks from "./NavLinks.svelte";
import ThemeToggle from "./ThemeToggle.svelte";
</script>
  
  <header class="lg:hidden">
    <div class="flex items-center border-b p-4">
      <Sheet>
        <SheetTrigger>
          <Button variant="ghost" size="icon" class="mr-4">
            <Menu class="h-6 w-6" />
          </Button>
        </SheetTrigger>
  
        <SheetContent side="left" class="w-[250px] sm:w-[300px]">
   
            <SheetHeader>
              <SheetTitle class="mt-4">
                <Logo text="CatalogSearchAdmin" variant="square" />
              </SheetTitle>
            </SheetHeader>
            <ScrollArea  class="my-4 h-[calc(100vh-8rem)] pb-10 pl-6">
            
            {#if page.data.session}
              <nav class="mt-6">
                <NavLinks isMobile={true} />
              </nav>
            {/if}
  
            <div class="text-foreground-muted border-t px-4 py-2">
              <p class="font-mono text-xs tracking-tighter text-muted-foreground/50">version: {version}</p>
              <ThemeToggle />
            </div>
            
          </ScrollArea>
        </SheetContent>
      </Sheet>
      
      <Logo text="CatalogSearchAdmin" variant="horizontal" />
    </div>
  </header>
<script lang="ts">
import { page } from "$app/state";
import Image from "$lib/components/Image.svelte";
import { Smile } from "@lucide/svelte";
</script>
  
  {#if page.data.session}
    <div class="mt-2 px-4 pb-4">
      <div class="line-clamp-3 rounded border p-2">
        <div class="flex items-center justify-between gap-2">
          {#if page.data.session?.picture}
            <div class="h-8 w-8 rounded-full">
              <Image
                src={page.data.session?.picture}
                alt="User picture"
                class="h-8 w-8 opacity-40 grayscale transition-all hover:opacity-100 hover:grayscale-0"
              />
            </div>
          {:else}
            <div class="h-8 w-8 rounded-full">
              <Smile class="h-8 w-8 text-primary/40" />
            </div>
          {/if}
          <p
            class="overflow-ellipsis font-mono text-xs text-muted-foreground"
          >
            {page.data.session?.name.toLowerCase()}
          </p>
        </div>
  
        <p
          class="mt-1 line-clamp-[calc(var(--characters)/100)] overflow-ellipsis font-mono text-xs tracking-tighter text-muted-foreground/50"
        >
          {page.data.session?.email.toLowerCase()}
        </p>
      </div>
    </div>
  {/if}
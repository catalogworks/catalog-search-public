<script lang="ts">
import { Skeleton } from "$lib/components/ui/skeleton";
import { CircleX } from "@lucide/svelte";
import { onMount } from "svelte";
// Props
interface ImageWithSkeletonProps {
  src: string;
  alt?: string;
  class?: string;
}

let { src, alt = "", class: className = "" }: ImageWithSkeletonProps = $props();

// State
let loaded = $state(false);
let failed = $state(false);
let loading = $state(false);

onMount(() => {
  const img = new Image();
  img.src = src;
  loading = true;

  img.onload = () => {
    loading = false;
    loaded = true;
  };

  img.onerror = (error) => {
    loading = false;
    failed = true;
  };
});
</script>
  
  <div class={className}>
    {#if loaded}
    <img 
        src={`${src}`} 
        {alt}
        class="h-full w-full rounded-md object-cover"
        referrerpolicy="no-referrer"
    />
    {:else if failed}
      <div class="flex h-full w-full flex-col items-center justify-center rounded-md bg-primary/50">
        <CircleX class="text-red-500" />
        <!-- <p class="text-xs text-secondary-foreground/20">image load failed!</p> -->
      </div>
    {:else if loading}
    <Skeleton class="h-full w-full rounded-md" />


    {/if}

  </div>
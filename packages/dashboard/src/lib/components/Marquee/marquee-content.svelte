<script lang="ts" module>
import type { WithElementRef } from "bits-ui";
import type { Action } from "svelte/action";
import type { HTMLAttributes } from "svelte/elements";

export type MarqueeContentProps = WithElementRef<
  HTMLAttributes<HTMLDivElement>
> & {
  direction?: "left" | "right";
  speed?: number;
  pauseOnHover?: boolean;
  pauseOnClick?: boolean;
  gap?: number;
  repeat?: number;
};

type ResizeObserverAction = Action<HTMLDivElement, void>;
</script>
  
  <script lang="ts">
  import { cn } from "$lib/utils";
  
  // Props using $props() rune
  let {
    class: className = "",
    direction = "left",
    speed = 40,
    pauseOnHover = false,
    pauseOnClick = false,
    gap = 16,
    repeat = 2,
    ref = $bindable(null),
    children,
    ...restProps
  }: MarqueeContentProps = $props();
  
  // State using $state rune
  let contentWidth = $state(0);
  let containerWidth = $state(0);
  let isPaused = $state(false);
  let hasOverflow = $state(false);
  
  // Derived values using $derived rune
  const duration = $derived(contentWidth > 0 ? contentWidth / speed : 10);
  const directionClass = $derived(
    direction === "left" ? "animate-marquee" : "animate-marquee-reverse",
  );
  const pauseClass = $derived(isPaused ? "animate-pause" : "");
  const shouldAnimate = $derived(hasOverflow || repeat > 1);
  
  const handleContentResize: ResizeObserverAction = (node) => {
    const updateWidth = () => {
      contentWidth = node.clientWidth;
      checkOverflow();
    };
    
    updateWidth();
    
    const resizeObserver = new ResizeObserver(() => {
      updateWidth();
    });
    
    resizeObserver.observe(node);
    
    return {
      destroy() {
        resizeObserver.disconnect();
      }
    };
  };
  
  // Handle resize for container
  const handleContainerResize: ResizeObserverAction = (node) => {
    const updateWidth = () => {
      containerWidth = node.clientWidth;
      checkOverflow();
    };
    
    updateWidth();
    
    const resizeObserver = new ResizeObserver(() => {
      updateWidth();
    });
    
    resizeObserver.observe(node);
    
    return {
      destroy() {
        resizeObserver.disconnect();
      }
    };
  };
  
  function checkOverflow() {
    hasOverflow = contentWidth > containerWidth;
  }
  
  function handleMouseEnter() {
    if (pauseOnHover) {
      isPaused = true;
    }
  }
  
  function handleMouseLeave() {
    if (pauseOnHover) {
      isPaused = false;
    }
  }
  
  function handleClick() {
    if (pauseOnClick) {
      isPaused = !isPaused;
    }
  }
  
  function createArray(count: number) {
    return Array.from({ length: count }, (_, i) => i);
  }
  </script>
  
  <div
    bind:this={ref}
    class={cn("flex whitespace-nowrap overflow-hidden", className)}
    onmouseenter={handleMouseEnter}
    onmouseleave={handleMouseLeave}
    onclick={handleClick}
    use:handleContainerResize
    {...restProps}
  >
    {#if shouldAnimate}
      <div 
        class={cn("flex shrink-0 items-center gap-[var(--gap)]", directionClass, pauseClass)}
        style="--duration: {duration}s; --gap: {gap}px;"
        use:handleContentResize
      >
        {@render children?.()}
      </div>
      <div 
        class={cn("flex shrink-0 items-center gap-[var(--gap)]", directionClass, pauseClass)}
        style="--duration: {duration}s; --gap: {gap}px; animation-delay: calc(var(--duration) / 2 * -1)s;"
        aria-hidden="true"
      >
        {@render children?.()}
      </div>
    {:else}
      <!-- not enough content to scroll or repeat=1, center the content -->
      <div 
        class="mx-auto flex shrink-0 items-center gap-[var(--gap)]"
        style="--gap: {gap}px;"
        use:handleContentResize
      >
        {#each createArray(Math.max(1, repeat)) as _}
          {@render children?.()}
        {/each}
      </div>
    {/if}
  </div>
  
  <style lang="postcss">
    .animate-marquee {
      animation: scroll var(--duration) linear infinite;
    }
    
    .animate-marquee-reverse {
      animation: scroll-reverse var(--duration) linear infinite;
    }
    
    .animate-pause {
      animation-play-state: paused;
    }
  
    @keyframes scroll {
      from { transform: translateX(0); }
      to { transform: translateX(calc(-100% - var(--gap))); }
    }
    
    @keyframes scroll-reverse {
      from { transform: translateX(calc(-100% - var(--gap))); }
      to { transform: translateX(0); }
    }
  </style>
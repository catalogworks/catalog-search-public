<script lang="ts">
import { cn } from "$lib/utils";

const {
  ringCount = 2,
  usePrimaryColor = true,
}: {
  ringCount: number;
  usePrimaryColor: boolean;
} = $props();

// Derived classes for border and gradient (remain the same)
const ringBorderColorClass = $derived(() =>
  usePrimaryColor ? "border-primary/30" : "border-accent/30",
);
const ringBgGradientClass = $derived(() =>
  usePrimaryColor
    ? "from-primary/10 to-primary/30"
    : "from-accent/10 to-accent/30",
);

// CHANGE: Derive the full arbitrary shadow class string directly
// This mimics the original inline style's box-shadow value closely
const ringShadowClass = $derived(() =>
  usePrimaryColor
    ? "shadow-[0_0_15px_hsl(var(--primary)/0.4)]" // Note: no spaces around / needed here
    : "shadow-[0_0_15px_hsl(var(--accent)/0.4)]",
);

const centerGlowBgClass = $derived(() =>
  usePrimaryColor ? "bg-primary" : "bg-accent",
);
</script>
  
  <div class="fixed inset-0 -z-10 overflow-hidden">
    <div class="absolute inset-0 flex items-center justify-center">
      <div
        class="transform-style-preserve-3d relative h-screen w-screen"
        style="perspective: 1000px;"
      >
        {#each Array(ringCount) as _, i}
          <div
            class={cn("absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 rounded border bg-gradient-to-b animate-tunnel-ring will-change-transform will-change-opacity", ringBorderColorClass(), ringBgGradientClass(), ringShadowClass())}
            style="
              --ring-index: {i}; 
              width: min(calc(60px + var(--ring-index) * 5vw), calc(20px + var(--ring-index) * 60px));
              height: min(calc(60px + var(--ring-index) * 5vw), calc(20px + var(--ring-index) * 60px));
              animation-delay: calc(var(--ring-index) * -0.5s);
            "
          >
          </div>
        {/each}
  
        <div
          class={cn("absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full opacity-60 blur-md w-[min(10vw,40px)] h-[min(10vw,40px)] animate-pulse-custom will-change-opacity",centerGlowBgClass())}

        
        >
        </div>
      </div>
    </div>
  </div>
  
  <style>
    /* Optional: Utility for transform-style */
    .transform-style-preserve-3d {
      transform-style: preserve-3d;
    }
  </style>
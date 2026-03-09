<script lang="ts" module>
import type { WithElementRef } from "bits-ui";
import type { HTMLAttributes } from "svelte/elements";

export type MarqueeItemProps = WithElementRef<HTMLAttributes<HTMLDivElement>>;
</script>

<script>
import { cn } from "$lib/utils";

let { 
    class: className = "",
    ref = $bindable(null),
 children
 , ...restProps }: MarqueeItemProps = $props();
 
</script>
  
  <div 
  bind:this={ref}
  class={cn("flex-shrink-0", className)}
    {...restProps}
  >
    {@render children?.()}
  </div>
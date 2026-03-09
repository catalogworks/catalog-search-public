<script lang="ts" module>
import type { WithElementRef } from "bits-ui";
import type { HTMLAttributes } from "svelte/elements";

import { type VariantProps, tv } from "tailwind-variants";

export const marqueeVariants = tv({
  base: "relative overflow-hidden",
  variants: {
    size: {
      default: "h-10",
      sm: "h-8",
      lg: "h-16",
    },
    variant: {
      default: "bg-background border rounded-md",
      ghost: "bg-transparent border-none",
      outline: "bg-transparent border rounded-md",
    },
  },
  defaultVariants: {
    size: "default",
    variant: "default",
  },
});

export type MarqueeVariant = VariantProps<typeof marqueeVariants>["variant"];
export type MarqueeSize = VariantProps<typeof marqueeVariants>["size"];

export type MarqueeProps = WithElementRef<HTMLAttributes<HTMLDivElement>> & {
  variant?: MarqueeVariant;
  size?: MarqueeSize;
};
</script>
<script lang="ts" >
import { cn } from "$lib/utils";


let {
  class: className,
  size = "default",
  variant = "default",
  children,
  ...restProps
}: MarqueeProps = $props();
</script>
  
  <div class={cn(marqueeVariants({ size, variant }), className)}
    {...restProps}
    >
    {@render children?.()}
</div>
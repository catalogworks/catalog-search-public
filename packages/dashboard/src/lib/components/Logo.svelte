<script lang="ts">
const {
  text = "FamilyMart",
  variant = "horizontal", // "horizontal" or "square"
  compact = false, // For extra-compact display in very tight spaces
} = $props<{
  text?: string;
  variant?: "horizontal" | "square";
  compact?: boolean;
}>();

// Determine if we should show text based on variant and compact mode
const showText = $derived(() => {
  // In square variant with compact mode, we don't show text
  if (variant === "square" && compact) return false;
  return true;
});

// Adjust bar sizes based on variant
const barClasses = $derived(() => {
  if (variant === "square") {
    // For square variant, bars are full width
    return "h-4 rounded-sm w-full";
  }
  // Force horizontal bars to maintain width on all screen sizes
  return "h-4 rounded-sm w-10"; // Removed md: prefix to keep consistent width
});

// Adjust flex direction based on variant
const containerClasses = $derived(() => {
  if (variant === "square") {
    // For square variant, stack everything vertically
    return "flex flex-col max-w-full";
  }
  // Force horizontal layout on all screen sizes
  return "flex flex-row items-center"; // Removed conditional md: prefixes
});

// Adjust gap and margin based on variant
const barContainerClasses = $derived(() => {
  if (variant === "square") {
    // Square variant has equal spacing and takes full width
    return "mb-2 flex flex-col gap-1 w-full";
  }
  // Force consistent margin on all screen sizes
  return "mr-2 flex flex-col gap-1"; // Removed conditional md: prefixes
});

// Adjust text size based on variant and set color to match screenshots
const textClasses = $derived(() => {
  if (variant === "square") {
    // Text is centered and truncated if needed in square variant
    return "text-xl text-center font-bold tracking-tighter text-primary truncate w-full";
  }
  return "text-2xl font-bold tracking-tighter text-primary";
});
</script>
    
  <div class={containerClasses()}>
    <div class={barContainerClasses()}>
      <div class={`${barClasses()} bg-primary`}></div>
      <div class={`${barClasses()} bg-secondary`}></div>
    </div>
    
    {#if showText()}
      <div class={textClasses()}>
        {text}
      </div>
    {/if}
  </div>
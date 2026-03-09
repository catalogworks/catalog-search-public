<script lang="ts">
import type { ToastVariant } from "$lib/stores/toast";
import { XIcon } from "@lucide/svelte";
import { fly } from "svelte/transition";

const {
  variant = "default",
  title,
  description,
  dismiss,
} = $props<{
  variant?: ToastVariant;
  title?: string;
  description: string;
  dismiss?: (value: string) => void;
}>();

function getVariantClasses(variant: ToastVariant): string {
  switch (variant) {
    case "success":
      return "bg-green-100 dark:bg-green-900 border-green-300 dark:border-green-700 text-green-800 dark:text-green-100";
    case "destructive":
      return "bg-red-100 dark:bg-red-900 border-red-300 dark:border-red-700 text-red-800 dark:text-red-100";
    case "info":
      return "bg-blue-100 dark:bg-blue-900 border-blue-300 dark:border-blue-700 text-blue-800 dark:text-blue-100";
    case "warning":
      return "bg-yellow-100 dark:bg-yellow-900 border-yellow-300 dark:border-yellow-700 text-yellow-800 dark:text-yellow-100";
    default:
      return "border-gray-200 dark:border-gray-700 text-gray-900 dark:text-gray-100";
  }
}

function handleDismiss() {
  if (dismiss) {
    dismiss(title || description);
  }
}
</script>
  
  <div 
    class={`rounded-lg border p-4 shadow-md ${getVariantClasses(variant)} backdrop-blur-sm`}
    role="alert"
    transition:fly={{ x: 300, duration: 300 }}
  >
    <div class="flex items-start justify-between">
      <div class="flex-1">
        {#if title}
          <h3 class="font-medium">{title}</h3>
        {/if}
        <div class={title ? 'text-xs mt-1 truncate' : ''}>
          {description}
        </div>
      </div>
      
      <button 
        class="ml-4 rounded-md p-1 hover:bg-black/10 dark:hover:bg-white/20"
        onclick={handleDismiss}
        aria-label="Dismiss"
      >
        <XIcon class="h-4 w-4" />
      </button>
    </div>
  </div>
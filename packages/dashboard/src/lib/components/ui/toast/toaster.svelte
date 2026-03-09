<script lang="ts">
import { dismissToast, toasts } from "$lib/stores/toast";
import Toast from "./toast.svelte";
</script>
  
  <div 
    class="fixed bottom-0 right-0 z-50 flex max-h-screen flex-col gap-2 overflow-hidden p-4"
    aria-live="assertive"
    aria-relevant="additions"
  >
    {#each $toasts as toast (toast.id)}
      <div class="toast-animation">
        <Toast
          variant={toast.variant}
          title={toast.title}
          description={toast.description}
          dismiss={() => dismissToast(toast.id)}
        />
      </div>
    {/each}
  </div>
  
  <style>
    .toast-animation {
      width: 100%;
      max-width: 350px;
    }
  </style>
<script lang="ts">
import JSONViewer from "$lib/components/JSONViewer.svelte";

interface DocumentViewerProps {
  document: Record<string, unknown>;
}

let { document }: DocumentViewerProps = $props();

// export let document: Record<string, unknown>;

// Keep track of active tab
let activeTab = $state("formatted");

// Filter out primary attributes for the summary view
function getPrimaryAttributes(
  doc: Record<string, unknown>,
): [string, unknown][] {
  // Try to determine primary attributes
  // Strategy: display id, name, title, or key attributes first
  // followed by the first few attributes that have short values
  const priorityKeys = ["id", "uid", "_id", "name", "title", "key", "slug"];
  const primaryEntries: [string, unknown][] = [];
  const secondaryEntries: [string, unknown][] = [];

  for (const [key, value] of Object.entries(doc)) {
    if (priorityKeys.includes(key)) {
      primaryEntries.push([key, value]);
    } else if (
      typeof value !== "object" ||
      value === null ||
      (Array.isArray(value) && value.length <= 3)
    ) {
      // If it's a primitive value or a small array
      secondaryEntries.push([key, value]);
    }
  }

  // Combine and limit to a reasonable number of properties
  return [
    ...primaryEntries,
    ...secondaryEntries.slice(0, 5 - primaryEntries.length),
  ];
}

let primaryAttributes = $derived(getPrimaryAttributes(document));

// Format for display in the raw view
let jsonString = $derived(JSON.stringify(document, null, 2));
</script>
  
  <div class="overflow-hidden rounded-md border">
    <div class="flex border-b">
      <button 
        class="px-4 py-2 text-sm font-medium transition-colors focus:outline-none"
        class:text-primary={activeTab === "formatted"}
        class:border-b-2={activeTab === "formatted"}
        class:border-primary={activeTab === "formatted"}
        class:text-gray-500={activeTab !== "formatted"}
        class:dark:text-gray-400={activeTab !== "formatted"}
        class:hover:text-gray-700={activeTab !== "formatted"}
        class:dark:hover:text-gray-300={activeTab !== "formatted"}
        onclick={() => activeTab = "formatted"}
      >
        Formatted
      </button>
      <button 
        class="px-4 py-2 text-sm font-medium transition-colors focus:outline-none"
        class:text-primary={activeTab === "summary"}
        class:border-b-2={activeTab === "summary"}
        class:border-primary={activeTab === "summary"}
        class:text-gray-500={activeTab !== "summary"}
        class:dark:text-gray-400={activeTab !== "summary"}
        class:hover:text-gray-700={activeTab !== "summary"}
        class:dark:hover:text-gray-300={activeTab !== "summary"}
        onclick={() => activeTab = "summary"}
      >
        Summary
      </button>
      <button 
        class="px-4 py-2 text-sm font-medium transition-colors focus:outline-none"
        class:text-primary={activeTab === "raw"}
        class:border-b-2={activeTab === "raw"}
        class:border-primary={activeTab === "raw"}
        class:text-gray-500={activeTab !== "raw"}
        class:dark:text-gray-400={activeTab !== "raw"}
        class:hover:text-gray-700={activeTab !== "raw"}
        class:dark:hover:text-gray-300={activeTab !== "raw"}
        onclick={() => activeTab = "raw"}
      >
        Raw
      </button>
    </div>
    
    <div class="p-4">
      {#if activeTab === "formatted"}
        <div class="max-h-[400px] overflow-y-auto">
          <JSONViewer data={document} expanded={true} />
        </div>
      {:else if activeTab === "summary"}
        <div class="space-y-2">
          {#each primaryAttributes as [key, value]}
            <div class="flex items-start">
              <div class="w-1/3 font-medium">{key}:</div>
              <div class="w-2/3">
                {#if typeof value === "object" && value !== null}
                  <JSONViewer data={value} />
                {:else}
                  {typeof value === "string" ? value : JSON.stringify(value)}
                {/if}
              </div>
            </div>
          {/each}
          {#if Object.keys(document).length > primaryAttributes.length}
            <div class="mt-2 text-sm text-muted-foreground">
              +{Object.keys(document).length - primaryAttributes.length} more fields
            </div>
          {/if}
        </div>
      {:else if activeTab === "raw"}
        <pre class="max-h-[400px] overflow-x-auto text-xs">{jsonString}</pre>
      {/if}
    </div>
  </div>
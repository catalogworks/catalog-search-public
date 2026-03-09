<script lang="ts">
import Self from "./JSONViewer.svelte";

export let data: unknown;
export const expanded: boolean = true;
export const level: number = 0;

// Format value based on its type
function formatValue(value: unknown): string {
  if (value === null) return "null";
  if (value === undefined) return "undefined";
  if (typeof value === "string") return `"${value}"`;
  return String(value);
}

// Determine if an object can be expanded
function isExpandable(value: unknown): boolean {
  return (
    value !== null && typeof value === "object" && Object.keys(value).length > 0
  );
}

// Toggle expanded state
let isExpanded = expanded;
function toggleExpand(): void {
  isExpanded = !isExpanded;
}

// Generate indentation based on level
$: indent = " ".repeat(level * 2);

// Get value type
function getType(value: unknown): string {
  if (value === null) return "null";
  if (Array.isArray(value)) return "array";
  return typeof value;
}

// Get color class based on value type
function getColorClass(value: unknown): string {
  const type = getType(value);
  switch (type) {
    case "string":
      return "text-green-600 dark:text-green-400";
    case "number":
      return "text-blue-600 dark:text-blue-400";
    case "boolean":
      return "text-purple-600 dark:text-purple-400";
    case "null":
      return "text-gray-500 dark:text-gray-400";
    default:
      return "text-gray-800 dark:text-gray-200";
  }
}
</script>
  
  {#if Array.isArray(data)}
    <div class="relative pl-4">
      <div class="flex items-start">
        <button 
          class="mr-1 focus:outline-none" 
          on:click={toggleExpand}
          aria-label={isExpanded ? "Collapse array" : "Expand array"}
        >
          <span class="font-mono text-gray-500 dark:text-gray-400">
            {isExpanded ? "▼" : "►"}
          </span>
        </button>
        <span class="font-mono text-gray-800 dark:text-gray-200">[ {isExpanded ? "" : "..."}</span>
      </div>
  
      {#if isExpanded}
        <div class="ml-1 border-l-2 border-gray-300 pl-2 dark:border-gray-700">
          {#each data as item, i}
            <div class="font-mono">
              {#if isExpandable(item)}
                <Self data={item} level={level + 1} />
              {:else}
                <span class={getColorClass(item)}>{formatValue(item)}</span>
              {/if}
              {i < data.length - 1 ? "," : ""}
            </div>
          {/each}
        </div>
        <div class="font-mono">]</div>
      {:else}
        <span class="font-mono">]</span>
      {/if}
    </div>
  {:else if data !== null && typeof data === "object"}
    <div class="relative pl-4">
      <div class="flex items-start">
        <button 
          class="mr-1 focus:outline-none" 
          on:click={toggleExpand}
          aria-label={isExpanded ? "Collapse object" : "Expand object"}
        >
          <span class="font-mono text-gray-500 dark:text-gray-400">
            {isExpanded ? "▼" : "►"}
          </span>
        </button>
        <span class="font-mono text-gray-800 dark:text-gray-200">{ isExpanded ? "" : "..."}</span>
      </div>
  
      {#if isExpanded}
        <div class="ml-1 border-l-2 border-gray-300 pl-2 dark:border-gray-700">
          {#each Object.entries(data) as [key, value], i}
            <div class="font-mono">
              <span class="text-gray-900 dark:text-gray-100">"{key}"</span>: 
              {#if isExpandable(value)}
                <Self data={value} level={level + 1} />
              {:else}
                <span class={getColorClass(value)}>{formatValue(value)}</span>
              {/if}
              {i < Object.keys(data).length - 1 ? "," : ""}
            </div>
          {/each}
        </div>
        <div class="font-mono">}</div>
      {:else}
        <span class="font-mono">}</span>
      {/if}
    </div>
  {:else}
    <span class={`font-mono ${getColorClass(data)}`}>{formatValue(data)}</span>
  {/if}
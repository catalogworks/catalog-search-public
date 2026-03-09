<script lang="ts">
import {
  LOG_LEVELS,
  LOG_MODES,
  LOG_TYPES,
  type LogMode,
  type LogSettings,
} from "$lib/services/logs";

interface LogStreamViewerProps {
  logs: string[];
  isStreaming: boolean;
  autoScroll: boolean | undefined;
  mode: LogMode;
  clear: () => void;
}

// Props
let {
  logs = $bindable(),
  isStreaming = $bindable(),
  autoScroll = $bindable(),
  mode = $bindable(),
  clear = $bindable(),
}: LogStreamViewerProps = $props();

// Reference to the log container for scrolling
let logContainer: HTMLDivElement;

// Track if the user has manually scrolled up
let userHasScrolled = false;

function handleScroll() {
  const { scrollTop, scrollHeight, clientHeight } = logContainer;
  const isAtBottom = scrollTop + clientHeight >= scrollHeight - 50;

  userHasScrolled = !isAtBottom;
}

// Scroll to bottom when new logs arrive
$effect(() => {
  if (logs.length > 0 && autoScroll && !userHasScrolled && logContainer) {
    setTimeout(() => {
      logContainer.scrollTop = logContainer.scrollHeight;
    }, 0);
  }
});

// Parse JSON log entries if in JSON mode
function formatLogEntry(entry: string): string {
  if (mode === "json") {
    try {
      const parsed = JSON.parse(entry);
      return JSON.stringify(parsed, null, 2);
    } catch {
      return entry;
    }
  }
  return entry;
}

// Clear all logs
function clearLogs() {
  clear();
}

// Force scroll to bottom
function scrollToBottom() {
  if (logContainer) {
    logContainer.scrollTop = logContainer.scrollHeight;
    userHasScrolled = false;
  }
}

// Format different log levels with colors
function getLogLevelClass(line: string): string {
  if (line.includes(" ERROR ") || line.includes('"level":"error"')) {
    return "text-red-500 dark:text-red-400";
  }
  if (line.includes(" WARN ") || line.includes('"level":"warn"')) {
    return "text-yellow-500 dark:text-yellow-300";
  }
  if (line.includes(" DEBUG ") || line.includes('"level":"debug"')) {
    return "text-blue-500 dark:text-blue-400";
  }
  if (line.includes(" TRACE ") || line.includes('"level":"trace"')) {
    return "text-purple-500 dark:text-purple-400";
  }
  return "";
}
</script>
  
  <div class="flex h-full flex-col">
    <div class="mb-2 flex items-center justify-between">
      <div class="flex items-center gap-2">
        <div class="relative mr-1 flex h-3 w-3">
          {#if isStreaming}
            <span class="absolute h-full w-full animate-ping rounded-full bg-green-400 opacity-75"></span>
            <span class="relative h-3 w-3 rounded-full bg-green-500"></span>
          {:else}
            <span class="relative h-3 w-3 rounded-full bg-gray-300 dark:bg-gray-600"></span>
          {/if}
        </div>
        <span class="text-sm">
          {isStreaming ? 'Streaming logs...' : 'Stream stopped'}
        </span>
      </div>
      
      <div class="flex gap-2">
        <button 
          class="rounded bg-primary/10 px-2 py-1 text-xs hover:bg-primary/20"
          onclick={scrollToBottom}
          disabled={!logs.length}
        >
          Scroll to Bottom
        </button>
        
        <button 
          class="rounded bg-destructive/10 px-2 py-1 text-xs text-destructive hover:bg-destructive/20"
          onclick={clearLogs}
          disabled={!logs.length}
        >
          Clear Logs
        </button>
      </div>
    </div>
    
    <div 
      bind:this={logContainer}
      onscroll={handleScroll}
      class="text-green flex-1 overflow-auto rounded-md bg-black/90 p-4 font-mono text-xs"
    >
      {#if logs && logs.length === 0}
        <div class="py-16 text-center text-gray-500">
          No logs available. Start streaming to see logs.
        </div>
      {:else}
        {#each logs as log}
          <div class={`whitespace-pre-wrap mb-1 ${getLogLevelClass(log)}`}>
            {formatLogEntry(log)}
          </div>
        {/each}
      {/if}
    </div>
  </div>
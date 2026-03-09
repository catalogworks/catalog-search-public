<script lang="ts">
import {
  DEFAULT_LOG_SETTINGS,
  LOG_LEVELS,
  LOG_MODES,
  LOG_TYPES,
  type LogMode,
  type LogSettings,
  getLogSettings,
  startLogStream,
  stopLogStream,
  updateLogSettings,
} from "$lib/services/logs";
import { meilisearchReady } from "$lib/stores/meilisearch-ready";
import { onDestroy } from "svelte";

import LogStreamViewer from "$lib/components/LogStreamViewer.svelte";
import { Alert, AlertDescription, AlertTitle } from "$lib/components/ui/alert";
import { Button } from "$lib/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "$lib/components/ui/card";
import { Input } from "$lib/components/ui/input";
import { Label } from "$lib/components/ui/label";
import * as Select from "$lib/components/ui/select/index.js";
import { Switch } from "$lib/components/ui/switch";
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "$lib/components/ui/tabs";
import { useToast } from "$lib/components/ui/toast";
import { AlertCircleIcon, CheckCircleIcon, InfoIcon } from "@lucide/svelte";
import type { LogLevel } from "vite";

const { toast } = useToast();

// Current log settings
let logSettings = $state<LogSettings>({ ...DEFAULT_LOG_SETTINGS });
let isLoading = $state(false);
let isSaving = $state(false);
let error = $state<string | null>(null);
let successMessage = $state<string | null>(null);

// For log streaming
let streamLogs = $state<string[]>([]);
let isStreaming = $state(false);
let stopStream = $state<(() => Promise<void>) | null>(null);
let streamMode = $state<LogMode>("human");
let streamTarget = $state("meilisearch=trace");
let autoScroll = $state<true | undefined>(true);

// Replace onMount with reactive statement
$effect(() => {
  if ($meilisearchReady) {
    initializePage();
  }
});

// Cleanup on component destruction
onDestroy(() => {
  if (stopStream) {
    stopStream();
  }
});

function initializePage() {
  logSettings = getLogSettings();
}

// Function to get the current log level for a type
function getLogLevel(logType: string) {
  return logSettings[logType] || "info"; // Default to info if not set
}

// Function to update a log level
function updateLogLevel(logType: string, level: string) {
  logSettings = {
    ...logSettings,
    [logType]: level as LogLevel,
  };
}

// Function to reset to default log settings
function resetToDefault() {
  logSettings = { ...DEFAULT_LOG_SETTINGS };
  saveLogSettings();
}

// Save settings to localStorage and update MeiliSearch
async function saveLogSettings() {
  isSaving = true;
  error = null;
  successMessage = null;

  try {
    // Save to localStorage for persistence
    localStorage.setItem(
      "meilisearch-log-settings",
      JSON.stringify(logSettings),
    );

    // Update MeiliSearch
    const result = await updateLogSettings(logSettings);

    if (result.success) {
      successMessage = "Log settings updated successfully";
      toast({
        title: "Success",
        description: successMessage,
        variant: "success",
      });
    } else {
      error = result.message || "Failed to update log settings";
      toast({
        title: "Error",
        description: error,
        variant: "destructive",
      });
    }
  } catch (err) {
    error = (err as Error).message || "An unexpected error occurred";
    toast({
      title: "Error",
      description: error,
      variant: "destructive",
    });
  } finally {
    isSaving = false;
  }
}

// Start the log stream
function startStream() {
  if (isStreaming) return;

  try {
    stopStream = startLogStream(
      streamMode,
      streamTarget,
      // Handle incoming log messages
      (message) => {
        // Split multiline messages and add each line
        const lines = message.split("\n").filter((line) => line.trim());
        streamLogs = [...streamLogs, ...lines];

        // Keep only the last 1000 log entries to prevent performance issues
        if (streamLogs.length > 1000) {
          streamLogs = streamLogs.slice(streamLogs.length - 1000);
        }
      },
      // Handle errors
      (error) => {
        toast({
          title: "Stream Error",
          description: error.message,
          variant: "destructive",
        });
        isStreaming = false;
      },
    );

    isStreaming = true;
  } catch (err) {
    toast({
      title: "Failed to Start Stream",
      description: (err as Error).message,
      variant: "destructive",
    });
  }
}

// Stop the log stream
async function stopStreamIfRunning() {
  if (stopStream) {
    await stopStream();
    stopStream = null;
    isStreaming = false;
  }
}

// Stop the log stream
async function stopStreamEvenIfNotRunning() {
  if (stopStream) {
    await stopLogStream();
    stopStream = null;
    isStreaming = false;
  }
}

// Handle mode change
function handleModeChange(value: string) {
  streamMode = value as LogMode;

  // If currently streaming, restart to apply new mode
  if (isStreaming) {
    stopStreamIfRunning().then(() => startStream());
  }
}

// Clear the logs
function clearLogs() {
  streamLogs = [];
}

// Get trigger text for select component
function getLogLevelText(value: string) {
  return LOG_LEVELS.find((level) => level.value === value)?.label || "Info";
}

function getLogModeText(value: string) {
  return LOG_MODES.find((mode) => mode.value === value)?.label || "Human";
}
</script>
    
  <div class="mx-auto max-w-6xl space-y-6">
    <div class="flex items-center justify-between">
      <h1 class="text-3xl font-bold tracking-tight">Log Management</h1>
    </div>
    
    <Alert>
      <InfoIcon class="h-4 w-4" />
      <AlertTitle>Log Management</AlertTitle>
      <AlertDescription>
        Configure logging levels and view real-time logs from your MeiliSearch instance.
      </AlertDescription>
    </Alert>
    
    <Tabs value="settings">
      <TabsList >
        <TabsTrigger value="settings">Log Settings</TabsTrigger>
        <TabsTrigger value="stream">Log Stream</TabsTrigger>
      </TabsList>
      
      <!-- Settings tab - standard layout with max-height to prevent footer expansion -->
      <TabsContent value="settings">
        <Card>
          <CardHeader>
            <CardTitle>MeiliSearch Log Levels</CardTitle>
            <CardDescription>
              Control the verbosity of logs for each MeiliSearch component
            </CardDescription>
          </CardHeader>
          
          <!-- Scrollable content -->
          <CardContent class="overflow-auto">
            {#if error}
              <Alert variant="destructive" class="mb-4">
                <AlertCircleIcon class="h-4 w-4" />
                <AlertTitle>Error</AlertTitle>
                <AlertDescription>{error}</AlertDescription>
              </Alert>
            {/if}
            
            {#if successMessage}
              <Alert variant="default" class="mb-4">
                <CheckCircleIcon class="h-4 w-4" />
                <AlertTitle>Success</AlertTitle>
                <AlertDescription>{successMessage}</AlertDescription>
              </Alert>
            {/if}
            
            <div class="space-y-6">
              {#each LOG_TYPES as logType}
                <div class="grid grid-cols-1 items-center gap-4 md:grid-cols-12">
                  <div class="md:col-span-4">
                    <Label>{logType.label}</Label>
                    <p class="text-sm text-muted-foreground">{logType.description}</p>
                  </div>
                  
                  <div class="md:col-span-6">
                    <Select.Root 
                      type="single" 
                      name={`log-${logType.value}`} 
                      value={getLogLevel(logType.value)}
                      onValueChange={(value) => updateLogLevel(logType.value, value)}
                    >
                      <Select.Trigger class="w-full">
                        {getLogLevelText(getLogLevel(logType.value))}
                      </Select.Trigger>
                      <Select.Content>
                        <Select.Group>
                          {#each LOG_LEVELS as level}
                            <Select.Item value={level.value} label={level.label}>
                              <div class="flex flex-col">
                                <span>{level.label}</span>
                                <span class="text-xs text-muted-foreground">{level.description}</span>
                              </div>
                            </Select.Item>
                          {/each}
                        </Select.Group>
                      </Select.Content>
                    </Select.Root>
                  </div>
                </div>
              {/each}
            </div>
          </CardContent>
          
          <CardFooter class="mt-auto flex flex-col justify-end gap-4 border-t py-4 sm:flex-row">
            <Button 
              variant="outline" 
              onclick={resetToDefault}
              disabled={isSaving}
            >
              Reset to Defaults
            </Button>
            <Button 
              onclick={saveLogSettings}
              disabled={isSaving}
            >
              {isSaving ? 'Saving...' : 'Save Settings'}
            </Button>
          </CardFooter>
        </Card>
      </TabsContent>
      
      <!-- Stream tab - with fixed height -->
      <TabsContent value="stream">
        <Card class="flex h-[calc(100vh-240px)] flex-col">
          <CardHeader>
            <div class="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
              <div>
                <CardTitle>Live Log Stream</CardTitle>
                <CardDescription>
                  View real-time logs from your MeiliSearch instance
                </CardDescription>
              </div>
              
              <div class="flex flex-wrap gap-2">
                <!-- Stream controls -->
                <Button 
                  onclick={isStreaming ? stopStreamIfRunning : startStream}
                  variant={isStreaming ? "destructive" : "default"}
                >
                  {isStreaming ? 'Stop Stream' : 'Start Stream'}
                </Button>
                <Button
                  onclick={stopStreamEvenIfNotRunning}
                  variant="outline"
                > 
                  Stop Stream (even if not running)
                </Button>
              </div>
            </div>
          </CardHeader>
          
          <CardContent class="flex flex-1 flex-col overflow-hidden">
            <div class="mb-4 grid grid-cols-1 gap-4 md:grid-cols-2">
              <div>
                <Label for="stream-target" class="mb-2 block">Log Target</Label>
                <Input 
                  id="stream-target" 
                  placeholder="e.g., meilisearch=trace,http=info" 
                  bind:value={streamTarget}
                  disabled={isStreaming}
                />
                <p class="mt-1 text-xs text-muted-foreground">
                  Format: component=level (comma-separated for multiple)
                </p>
              </div>
              
              <div>
                <Label for="stream-mode" class="mb-2 block">Output Format</Label>
                <Select.Root 
                  type="single" 
                  name="stream-mode" 
                  value={streamMode}
                  onValueChange={handleModeChange}
                  disabled={isStreaming}
                >
                  <Select.Trigger class="w-full" id="stream-mode">
                    {getLogModeText(streamMode)}
                  </Select.Trigger>
                  <Select.Content>
                    <Select.Group>
                      {#each LOG_MODES as mode}
                        <Select.Item value={mode.value} label={mode.label}>
                          <div class="flex flex-col">
                            <span>{mode.label}</span>
                            <span class="text-xs text-muted-foreground">{mode.description}</span>
                          </div>
                        </Select.Item>
                      {/each}
                    </Select.Group>
                  </Select.Content>
                </Select.Root>
              </div>
            </div>
            
            <div class="mb-2 flex items-center gap-2">
              <Switch 
                id="auto-scroll" 
                checked={autoScroll === true} 
                onCheckedChange={(checked) => {
                  if (checked) {
                    autoScroll = true;
                  } else {
                    autoScroll = undefined;
                  }
                }}
              />
              <Label for="auto-scroll">Auto-scroll to newest logs</Label>
            </div>
            
            <div class="flex-1 overflow-hidden rounded-md border px-2 py-2">
              <LogStreamViewer 
                bind:logs={streamLogs}
                bind:isStreaming
                bind:autoScroll
                bind:mode={streamMode}
                clear={clearLogs}
              />
            </div>
          </CardContent>
        </Card>
      </TabsContent>
    </Tabs>
  </div>
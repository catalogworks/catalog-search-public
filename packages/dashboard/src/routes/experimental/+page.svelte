<script lang="ts">
import {
  type ExperimentalFeatures,
  FEATURE_DESCRIPTIONS,
  getExperimentalFeatures,
  toggleExperimentalFeature,
} from "$lib/services/experimental";
import { meilisearchReady } from "$lib/stores/meilisearch-ready";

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
import { Switch } from "$lib/components/ui/switch";
import { useToast } from "$lib/components/ui/toast";
import {
  AlertCircleIcon,
  AlertTriangleIcon,
  CheckCircleIcon,
} from "@lucide/svelte";

const { toast } = useToast();

// Feature state
let features: ExperimentalFeatures | null = null;
let isLoading = true;
let error: string | null = null;
let successMessage: string | null = null;

// Reactive statement to load features when MeiliSearch is ready
$: if ($meilisearchReady) {
  loadFeatures();
}

async function loadFeatures() {
  isLoading = true;
  error = null;

  try {
    features = await getExperimentalFeatures();
  } catch (err) {
    error = (err as Error).message || "Failed to load experimental features";
    toast({
      title: "Error",
      description: error,
      variant: "destructive",
    });
  } finally {
    isLoading = false;
  }
}

// Toggle a single feature
async function handleToggle(
  feature: keyof ExperimentalFeatures,
  enabled: boolean,
) {
  if (!features) return;

  // Optimistically update UI
  features = { ...features, [feature]: enabled };

  try {
    features = await toggleExperimentalFeature(feature, enabled);

    // Show brief success message
    successMessage = `${feature} ${enabled ? "enabled" : "disabled"} successfully`;
    toast({
      title: "Success",
      description: successMessage,
      variant: "success",
    });

    // Clear success message after 3 seconds
    setTimeout(() => {
      successMessage = null;
    }, 3000);
  } catch (err) {
    // Revert UI on error
    loadFeatures(); // Reload all features to ensure consistency

    error = (err as Error).message || `Failed to update ${feature}`;
    toast({
      title: "Error",
      description: error,
      variant: "destructive",
    });
  }
}

// Feature names with better formatting
function formatFeatureName(name: string): string {
  // Simple conversion: logsRoute -> Logs Route
  return name
    .replace(/([A-Z])/g, " $1") // Add space before capital letters
    .replace(/^./, (str) => str.toUpperCase()); // Capitalize first letter
}
</script>
  
  <div class="mx-auto max-w-6xl space-y-6">
    <div class="flex items-center justify-between">
      <h1 class="text-3xl font-bold tracking-tight">Experimental Features</h1>
      
      <Button onclick={loadFeatures} variant="outline" disabled={isLoading}>
        {isLoading ? 'Loading...' : 'Refresh'}
      </Button>
    </div>
    
    <Alert variant="destructive">
      <AlertTriangleIcon class="h-4 w-4" />
      <AlertTitle>Experimental Features</AlertTitle>
      <AlertDescription>
        These features are experimental and may change or be removed in future versions.
        Use them at your own risk in production environments. Changes take effect immediately.
      </AlertDescription>
    </Alert>
    
    {#if error}
      <Alert variant="destructive">
        <AlertCircleIcon class="h-4 w-4" />
        <AlertTitle>Error</AlertTitle>
        <AlertDescription>{error}</AlertDescription>
      </Alert>
    {/if}
    
    {#if successMessage}
      <Alert variant="default">
        <CheckCircleIcon class="h-4 w-4" />
        <AlertTitle>Success</AlertTitle>
        <AlertDescription>{successMessage}</AlertDescription>
      </Alert>
    {/if}
    
    <Card>
      <CardHeader>
        <CardTitle>Experimental Feature Settings</CardTitle>
        <CardDescription>
          Enable or disable experimental MeiliSearch features
        </CardDescription>
      </CardHeader>
      <CardContent>
        {#if isLoading}
          <div class="py-8 text-center">
            <div class="inline-block h-8 w-8 animate-spin rounded-full border-4 border-solid border-primary border-r-transparent align-[-0.125em] motion-reduce:animate-[spin_1.5s_linear_infinite]"></div>
            <p class="mt-2 text-muted-foreground">Loading features...</p>
          </div>
        {:else if features}
          <div class="space-y-6">
            {#each Object.entries(features) as [feature, enabled]}
              <div class="flex items-center justify-between">
                <div class="space-y-0.5">
                  <div class="text-base font-medium">{formatFeatureName(feature)}</div>
                  <div class="text-sm text-muted-foreground">
                    {FEATURE_DESCRIPTIONS[feature as keyof ExperimentalFeatures]}
                  </div>
                </div>
                <Switch 
                  checked={enabled} 
                  onCheckedChange={(checked) => handleToggle(feature as keyof ExperimentalFeatures, checked)}
                />
              </div>
            {/each}
          </div>
        {:else}
          <div class="py-8 text-center">
            <p class="text-muted-foreground">No features available</p>
            <Button onclick={loadFeatures} variant="outline" class="mt-4">
              Try Again
            </Button>
          </div>
        {/if}
      </CardContent>
    </Card>
  </div>
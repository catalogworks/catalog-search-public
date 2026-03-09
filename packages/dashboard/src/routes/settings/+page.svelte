<script lang="ts">
import { getHealth } from "$lib/services/meilisearch";
import { settings } from "$lib/stores/settings";
import type { MeiliSearchSettings } from "$lib/types";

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
import { useToast } from "$lib/components/ui/toast";

const { toast } = useToast();

const tempSettings: MeiliSearchSettings = { ...$settings };
let isSubmitting = false;
let connectionStatus: "checking" | "connected" | "disconnected" | "stale" =
  "stale";

async function testConnection(): Promise<void> {
  connectionStatus = "checking";

  try {
    await getHealth();
    connectionStatus = "connected";
    toast({
      title: "Connection Successful",
      description: "Successfully connected to MeiliSearch",
      variant: "success",
    });
  } catch (error) {
    connectionStatus = "disconnected";
    toast({
      title: "Connection Failed",
      description: `Could not connect to MeiliSearch: ${(error as Error).message}`,
      variant: "destructive",
    });
  }
}

function saveSettings(): void {
  isSubmitting = true;

  // Update the settings store
  settings.set(tempSettings);

  // Show success message
  toast({
    title: "Settings Saved",
    description: "Your settings have been saved successfully",
    variant: "success",
  });

  // Test connection with new settings
  testConnection().finally(() => {
    isSubmitting = false;
  });
}
</script>
  
  <div class="mx-auto max-w-6xl space-y-6">
    <h1 class="text-3xl font-bold tracking-tight">Settings</h1>
    
    <Card>
      <CardHeader>
        <CardTitle>Connection Settings</CardTitle>
        <CardDescription>
          Configure your MeiliSearch connection settings
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form class="space-y-4">
          <div class="space-y-2">
            <Label for="host">MeiliSearch Host</Label>
            <Input 
              id="host" 
              type="text" 
              autocomplete="url"
              bind:value={tempSettings.host} 
              placeholder="http://localhost:7700"
            />
            <p class="text-sm text-muted-foreground">
              The URL of your MeiliSearch instance
            </p>
          </div>
          
          <div class="space-y-2">
            <Label for="apiKey">Master API Key</Label>
            <Input 
              id="apiKey" 
              type="password" 
              autocomplete="current-password"
              bind:value={tempSettings.apiKey} 
              placeholder="Optional if no key is configured"
            />
            <p class="text-sm text-muted-foreground">
              Your master API key for full access to MeiliSearch
            </p>
          </div>
          
          <div class="flex items-center justify-between pt-2">
            <div class="flex items-center gap-2">
              <div class="relative flex h-3 w-3">
                <span 
                  class={`${connectionStatus !== 'stale' ? 'animate-ping': ''} absolute h-full w-full rounded-full opacity-75 ${
                    connectionStatus === 'connected' ? 'bg-green-400' : 
                    connectionStatus === 'disconnected' ? 'bg-red-400' : 
                    connectionStatus === 'checking' ? 'bg-yellow-400' : 'bg-gray-400'
                  }`}
                ></span>
                <span 
                  class={`relative rounded-full h-3 w-3 ${
                    connectionStatus === 'connected' ? 'bg-green-500' : 
                    connectionStatus === 'disconnected' ? 'bg-red-500' : 
                    connectionStatus === 'checking' ? 'bg-yellow-500' : 'bg-gray-500'
                  }`}
                ></span>
              </div>
              <span>
                {connectionStatus === 'connected' ? 'Connected' : 
                 connectionStatus === 'disconnected' ? 'Disconnected' : 
                 connectionStatus === 'checking' ? 'Checking...' : ''}
              </span>
            </div>
            
            <Button type="button" variant="outline" onclick={testConnection}>
              Test Connection
            </Button>
          </div>
        </form>
      </CardContent>
      <CardFooter>
        <Button onclick={saveSettings} disabled={isSubmitting}>
          {isSubmitting ? 'Saving...' : 'Save Settings'}
        </Button>
      </CardFooter>
    </Card>
    

  </div>
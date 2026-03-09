<script lang="ts">
import { createKey, deleteKey } from "$lib/services/meilisearch";
import { keys, keysError, keysLoading, refreshKeys } from "$lib/stores/keys";
import type { MeiliSearchKey, NewKeyParams } from "$lib/types";

import { Badge } from "$lib/components/ui/badge";
import { Button } from "$lib/components/ui/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "$lib/components/ui/card";
import { Checkbox } from "$lib/components/ui/checkbox";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "$lib/components/ui/dialog";
import { Input } from "$lib/components/ui/input";
import { Label } from "$lib/components/ui/label";
import { Skeleton } from "$lib/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "$lib/components/ui/table";
import { Textarea } from "$lib/components/ui/textarea";
import { useToast } from "$lib/components/ui/toast";
import { meilisearchReady } from "$lib/stores/meilisearch-ready";

const { toast } = useToast();

let newKeyDialogOpen = false;
let confirmDeleteDialogOpen = false;
let newKey: NewKeyParams = {
  description: "",
  name: "",
  actions: ["*"],
  indexes: ["*"],
  expiresAt: null,
};
let isSubmitting = false;
let keyToDelete: MeiliSearchKey | null = null;

$: if ($meilisearchReady) {
  refreshKeys();
}

async function handleCreateKey(): Promise<void> {
  isSubmitting = true;

  try {
    await createKey(newKey);
    await refreshKeys();
    toast({
      title: "Success",
      description: "API key created successfully",
      variant: "success",
    });
    newKeyDialogOpen = false;
    newKey = {
      description: "",
      name: "",
      actions: ["*"],
      indexes: ["*"],
    };
  } catch (error) {
    toast({
      title: "Error",
      description: `Failed to create key: ${(error as Error).message}`,
      variant: "destructive",
    });
  } finally {
    isSubmitting = false;
  }
}

function handleDeleteKey(key: MeiliSearchKey): void {
  keyToDelete = key;
  confirmDeleteDialogOpen = true;
}

async function confirmDeleteKey(): Promise<void> {
  if (!keyToDelete) return;

  try {
    await deleteKey(keyToDelete.key);
    await refreshKeys();
    toast({
      title: "Success",
      description: "API key deleted successfully",
      variant: "success",
    });
  } catch (error) {
    toast({
      title: "Error",
      description: `Failed to delete key: ${(error as Error).message}`,
      variant: "destructive",
    });
  } finally {
    confirmDeleteDialogOpen = false;
    keyToDelete = null;
  }
}

const availableActions = [
  "search",
  "documents.add",
  "documents.get",
  "documents.delete",
  "indexes.create",
  "indexes.get",
  "indexes.update",
  "indexes.delete",
  "tasks.get",
  "settings.get",
  "settings.update",
  "stats.get",
  "dumps.create",
];

function toggleAllActions(checked: boolean): void {
  if (checked) {
    newKey.actions = ["*"];
  } else {
    newKey.actions = [];
  }
}

function toggleAction(action: string, checked: boolean): void {
  // If * is in the actions and we're adding a specific action, remove the *
  if (newKey.actions.includes("*") && checked && action !== "*") {
    newKey.actions = availableActions.filter((a) => a !== action);
  }

  if (checked) {
    if (!newKey.actions.includes(action)) {
      newKey.actions = [...newKey.actions, action];
    }
  } else {
    newKey.actions = newKey.actions.filter((a) => a !== action);
  }
}

function toggleAllIndexes(checked: boolean): void {
  if (checked) {
    newKey.indexes = ["*"];
  } else {
    newKey.indexes = [];
  }
}
</script>
  
  <div class="mx-auto max-w-6xl space-y-6">
    <div class="flex items-center justify-between">
      <h1 class="text-3xl font-bold tracking-tight">API Keys</h1>
      
      <Dialog bind:open={newKeyDialogOpen}>
        <DialogTrigger>
          <Button>Create New API Key</Button>
        </DialogTrigger>
        <DialogContent class="sm:max-w-[600px]">
          <DialogHeader>
            <DialogTitle>Create New API Key</DialogTitle>
            <DialogDescription>
              Create a new API key with specific access permissions.
            </DialogDescription>
          </DialogHeader>
          
          <div class="grid gap-4 py-4">
            <div class="grid grid-cols-4 items-center gap-4">
              <Label for="key-name" class="text-right">Name</Label>
              <Input id="key-name" class="col-span-3" bind:value={newKey.name} placeholder="Key name" />
            </div>
            
            <div class="grid grid-cols-4 items-center gap-4">
              <Label for="key-description" class="text-right">Description</Label>
              <Textarea 
                id="key-description" 
                class="col-span-3" 
                bind:value={newKey.description} 
                placeholder="Key description"
              />
            </div>
            
            <div class="grid grid-cols-4 items-start gap-4">
              <Label class="pt-2 text-right">Actions</Label>
              <div class="col-span-3 space-y-2">
                <div class="flex items-center space-x-2">
                  <Checkbox 
                    id="all-actions" 
                    checked={newKey.actions.includes('*')} 
                    onCheckedChange={(checked) => toggleAllActions(!!checked)} 
                  />
                  <Label for="all-actions" class="font-medium">All actions</Label>
                </div>
                
                {#if !newKey.actions.includes('*')}
                  <div class="grid grid-cols-1 gap-2 pt-2 md:grid-cols-2">
                    {#each availableActions as action}
                      <div class="flex items-center space-x-2">
                        <Checkbox 
                          id={`action-${action}`}
                          checked={newKey.actions.includes(action)}
                          onCheckedChange={(checked) => toggleAction(action, !!checked)}
                        />
                        <Label for={`action-${action}`}>{action}</Label>
                      </div>
                    {/each}
                  </div>
                {/if}
              </div>
            </div>
            
            <div class="grid grid-cols-4 items-center gap-4">
              <Label class="text-right">Indexes</Label>
              <div class="col-span-3">
                <div class="flex items-center space-x-2">
                  <Checkbox 
                    id="all-indexes" 
                    checked={newKey.indexes.includes('*')} 
                    onCheckedChange={(checked) => toggleAllIndexes(!!checked)} 
                  />
                  <Label for="all-indexes" class="font-medium">All indexes</Label>
                </div>
              </div>
            </div>
          </div>
          
          <DialogFooter>
            <Button type="button" variant="outline" onclick={() => newKeyDialogOpen = false}>
              Cancel
            </Button>
            <Button type="submit" disabled={isSubmitting} onclick={handleCreateKey}>
              {isSubmitting ? 'Creating...' : 'Create Key'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
    
    <Card>
      <CardHeader>
        <CardTitle>API Keys</CardTitle>
      </CardHeader>
      <CardContent>
        {#if $keysLoading}
          <div class="space-y-2">
            {#each Array(3) as _}
              <Skeleton class="h-12 w-full" />
            {/each}
          </div>
        {:else if $keysError}
          <div class="rounded-md bg-destructive/10 p-4 text-destructive">
            <p>Error loading API keys: {$keysError.message}</p>
            <Button variant="outline" class="mt-2" onclick={refreshKeys}>Retry</Button>
          </div>
        {:else}
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead>Key</TableHead>
                <TableHead>Actions</TableHead>
                <TableHead>Indexes</TableHead>
                <TableHead>Expires</TableHead>
                <TableHead class="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {#if $keys.length > 0}
                {#each $keys as key (key.key)}
                  <TableRow>
                    <TableCell>{key.name || '-'}</TableCell>
                    <TableCell>
                      <div class="flex items-center space-x-2">
                        <span class="font-mono">{key.key.substring(0, 8)}...</span>
                        <Button 
                          variant="ghost" 
                          size="sm" 
                          class="h-6 px-2"
                          onclick={() => {
                            navigator.clipboard.writeText(key.key);
                            toast({
                              description: "API key copied to clipboard"
                            });
                          }}
                        >
                          Copy
                        </Button>
                      </div>
                    </TableCell>
                    <TableCell>
                      {#if key.actions.includes('*')}
                        <Badge variant="secondary">All actions</Badge>
                      {:else}
                        <div class="flex flex-wrap gap-1">
                          {#each key.actions.slice(0, 2) as action}
                            <Badge variant="outline">{action}</Badge>
                          {/each}
                          {#if key.actions.length > 2}
                            <Badge variant="outline">+{key.actions.length - 2} more</Badge>
                          {/if}
                        </div>
                      {/if}
                    </TableCell>
                    <TableCell>
                      {#if key.indexes.includes('*')}
                        <Badge variant="secondary">All indexes</Badge>
                      {:else}
                        <div class="flex flex-wrap gap-1">
                          {#each key.indexes as index}
                            <Badge variant="outline">{index}</Badge>
                          {/each}
                        </div>
                      {/if}
                    </TableCell>
                    <TableCell>
                      {key.expiresAt ? new Date(key.expiresAt).toLocaleString() : 'Never'}
                    </TableCell>
                    <TableCell class="text-right">
                      <Button
                        variant="destructive"
                        size="sm"
                        onclick={() => handleDeleteKey(key)}
                      >
                        Delete
                      </Button>
                    </TableCell>
                  </TableRow>
                {/each}
              {:else}
                <TableRow>
                  <TableCell colspan={6} class="py-6 text-center">No API keys found</TableCell>
                </TableRow>
              {/if}
            </TableBody>
          </Table>
        {/if}
      </CardContent>
    </Card>
    
    <Dialog bind:open={confirmDeleteDialogOpen}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Delete API Key</DialogTitle>
          <DialogDescription>
            Are you sure you want to delete this API key? This action cannot be undone.
          </DialogDescription>
        </DialogHeader>
        <div class="py-4">
          {#if keyToDelete}
            <p class="font-medium">{keyToDelete.name || keyToDelete.key.substring(0, 12) + '...'}</p>
          {/if}
        </div>
        <DialogFooter>
          <Button variant="outline" onclick={() => confirmDeleteDialogOpen = false}>
            Cancel
          </Button>
          <Button variant="destructive" onclick={confirmDeleteKey}>
            Delete
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  </div>
<script lang="ts">
import { createIndex, deleteIndex } from "$lib/services/meilisearch";
import {
  indexes,
  indexesError,
  indexesLoading,
  refreshIndexes,
} from "$lib/stores/indexes";
import type { MeiliSearchIndex, NewIndexParams } from "$lib/types";

import { Button } from "$lib/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "$lib/components/ui/card";
import {
  Dialog,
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
import { useToast } from "$lib/components/ui/toast/index";
import { meilisearchReady } from "$lib/stores/meilisearch-ready";

const { toast } = useToast();

let newIndexDialogOpen = false;
let confirmDeleteDialogOpen = false;
let newIndex: NewIndexParams = {
  uid: "",
  primaryKey: "",
};
let isSubmitting = false;
let indexToDelete: MeiliSearchIndex | null = null;

$: if ($meilisearchReady) {
  refreshIndexes();
}

async function handleCreateIndex(): Promise<void> {
  isSubmitting = true;

  try {
    await createIndex(newIndex.uid, {
      primaryKey: newIndex.primaryKey || undefined,
    });
    await refreshIndexes();
    toast({
      title: "Success",
      description: "Index created successfully",
      variant: "success",
    });
    newIndexDialogOpen = false;
    newIndex = {
      uid: "",
      primaryKey: "",
    };
  } catch (error) {
    toast({
      title: "Error",
      description: `Failed to create index: ${(error as Error).message}`,
      variant: "destructive",
    });
  } finally {
    isSubmitting = false;
  }
}

function handleDeleteIndex(index: MeiliSearchIndex): void {
  indexToDelete = index;
  confirmDeleteDialogOpen = true;
}

async function confirmDeleteIndex(): Promise<void> {
  if (!indexToDelete) return;

  try {
    await deleteIndex(indexToDelete.uid);
    await refreshIndexes();
    toast({
      title: "Success",
      description: "Index deleted successfully",
      variant: "success",
    });
  } catch (error) {
    toast({
      title: "Error",
      description: `Failed to delete index: ${(error as Error).message}`,
      variant: "destructive",
    });
  } finally {
    confirmDeleteDialogOpen = false;
    indexToDelete = null;
  }
}
</script>
  
  <div class="mx-auto max-w-6xl space-y-6">
    <div class="flex items-center justify-between">
      <h1 class="text-3xl font-bold tracking-tight">Indexes</h1>
      
      <Dialog bind:open={newIndexDialogOpen}>
        <DialogTrigger >
          <Button>Create New Index</Button>
        </DialogTrigger>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Create New Index</DialogTitle>
            <DialogDescription>
              Create a new index for your documents.
            </DialogDescription>
          </DialogHeader>
          
          <div class="grid gap-4 py-4">
            <div class="grid grid-cols-4 items-center gap-4">
              <Label for="index-uid" class="text-right">Index UID</Label>
              <Input 
                id="index-uid" 
                class="col-span-3" 
                bind:value={newIndex.uid} 
                placeholder="e.g., products" 
                required
              />
            </div>
            
            <div class="grid grid-cols-4 items-center gap-4">
              <Label for="primary-key" class="text-right">Primary Key</Label>
              <Input 
                id="primary-key" 
                class="col-span-3" 
                bind:value={newIndex.primaryKey} 
                placeholder="e.g., id (optional)"
              />
            </div>
          </div>
          
          <DialogFooter>
            <Button type="button" variant="outline" onclick={() => newIndexDialogOpen = false}>
              Cancel
            </Button>
            <Button type="submit" disabled={isSubmitting} onclick={handleCreateIndex}>
              {isSubmitting ? 'Creating...' : 'Create Index'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
    
    {#if $indexesLoading}
      <div class="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {#each Array(3) as _}
          <Skeleton class="h-48" />
        {/each}
      </div>
    {:else if $indexesError}
      <Card>
        <CardContent class="pt-6">
          <div class="rounded-md bg-destructive/10 p-4 text-destructive">
            <p>Error loading indexes: {$indexesError.message}</p>
            <Button variant="outline" class="mt-2" onclick={refreshIndexes}>Retry</Button>
          </div>
        </CardContent>
      </Card>
    {:else if $indexes.length === 0}
      <Card>
        <CardContent class="flex min-h-[200px] flex-col items-center justify-center pt-6">
          <p class="mb-4 text-muted-foreground">No indexes found.</p>
          <Button onclick={() => newIndexDialogOpen = true}>Create your first index</Button>
        </CardContent>
      </Card>
    {:else}
      <div class="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {#each $indexes as index (index.uid)}
          <Card>
            <CardHeader>
              <div class="flex items-start justify-between">
                <CardTitle class="truncate py-2" title={index.uid}>{index.uid}</CardTitle>
                <Button 
                  variant="destructive" 
                  size="sm"
                  disabled={true}
                  onclick={() => handleDeleteIndex(index)}
                >
                  Delete
                </Button>
              </div>
            </CardHeader>
            <CardContent>
              <div class="space-y-2">
                <div class="flex justify-between">
                  <span class="text-muted-foreground">Primary Key:</span>
                  <span class="font-mono">{index.primaryKey || 'Not set'}</span>
                </div>
                <div class="flex justify-between">
                  <span class="text-muted-foreground">Documents:</span>
                  <span class="font-mono">{index.stats ? index.stats.numberOfDocuments.toLocaleString() : '0'}</span>
                </div>

              </div>
            </CardContent>
            <CardFooter>
              <Button variant="outline" class="w-full" href="/indexes/{index.uid}">
                View Details
              </Button>
            </CardFooter>
          </Card>
        {/each}
      </div>
    {/if}
    
    <Dialog bind:open={confirmDeleteDialogOpen}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Delete Index</DialogTitle>
          <DialogDescription>
            Are you sure you want to delete this index? This action cannot be undone and will permanently delete all documents in this index.
          </DialogDescription>
        </DialogHeader>
        <div class="py-4">
          {#if indexToDelete}
            <p class="font-medium">{indexToDelete.uid}</p>
          {/if}
        </div>
        <DialogFooter>
          <Button variant="outline" onclick={() => confirmDeleteDialogOpen = false}>
            Cancel
          </Button>
          <Button variant="destructive" onclick={confirmDeleteIndex}>
            Delete
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  </div>
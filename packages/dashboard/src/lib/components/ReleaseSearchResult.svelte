<script lang="ts">
import { Button } from "$lib/components/ui/button";
import { useToast } from "$lib/stores/toast";
import { getOptimizedImageUrl } from "$lib/utils/image";
import { createCatalogLink } from "$lib/utils/link";
import type { ReleaseHit } from "@catalogworks/search-utils/hits";
import { Link, Music, Tag } from "@lucide/svelte";
import DocumentViewer from "./DocumentViewer.svelte";
import Image from "./Image.svelte";
import Badge from "./ui/badge/badge.svelte";
import Separator from "./ui/separator/separator.svelte";

// Props
interface ReleaseSearchResultProps {
  result: ReleaseHit;
  indexUid: string;
  showFullResult?: boolean;
  showImage?: boolean;
}

let {
  result,
  indexUid,
  showFullResult = $bindable(),
  showImage = $bindable(),
}: ReleaseSearchResultProps = $props();

const { toast } = useToast();

function getImageURL(): string {
  try {
    if (!result || !showImage) return "";

    if (!result.artwork_uri) return "";

    return getOptimizedImageUrl({
      imageUri: result.artwork_uri,
      options: {
        quality: 8,
        width: 80,
        height: 80,
        imageFit: "cover",
        optimizer: "image",
      },
      isAvatar: false,
    });
  } catch (error) {
    return "";
  }
}

function getURL(): string {
  if (!result) return "";

  return createCatalogLink({
    documentType: "releases",
    releaseRequiredFields: {
      short_url: result.short_url,
      creator_id: result.creator.id,
      creator_handle: result.creator.handle,
    },
    isDev: result.chain_id === 84532,
  });
}

function formatDate(dateString: string | Date): string {
  if (!dateString) return "";

  const date = new Date(dateString);
  return date.toLocaleDateString();
}

let imageURL = $derived(getImageURL());
</script>
    
    <div class="mb-4 overflow-hidden rounded-md border bg-card p-4 shadow-sm transition-shadow duration-200 hover:shadow-md">
      <div class="flex flex-col space-y-3">
        <!-- Header with index type badge -->
        <div class="flex items-center justify-between">
          <div class="flex items-center gap-2">

          <Badge variant="default" class="bg-primary/90 font-semibold text-primary-foreground">
            {indexUid}
          </Badge>

          {#if result.is_hidden_by_artist || result.is_hidden_by_catalog}
          <Badge variant="destructive-outline">
            private
          </Badge>
          {/if}

          {#if result.chain_id && result.chain_id === 84532}
          <Badge variant="outline" class="font-mono font-semibold text-purple-400">
            dev
          </Badge>
          {/if}
          </div>
          
          <div class="flex items-center gap-2">
            <Button 
              variant="outline" 
              size="sm"
              onclick={() => showFullResult = !showFullResult}
            >
              {showFullResult ? 'Hide' : 'View'}
            </Button>
    
            <Button
              variant="ghost"
              size="sm"
              onclick={() => {
                const url = getURL();
                if (url) {
                  window.open(url, "_blank");
                }
              }}
            >
              <Link class="h-4 w-4" />
            </Button>
          </div>
        </div>
        
        <!-- Release info section -->
        <div class="flex gap-3">
          {#if imageURL && imageURL !== ''}
            <Image 
              src={imageURL} 
              alt={result.title || "Release artwork"}
              class="h-18 w-18 flex-shrink-0 rounded-md object-cover shadow-sm" 
            />
          {:else}
            <div class="h-18 w-18 flex flex-shrink-0 items-center justify-center rounded-md bg-primary/10 shadow-sm">
              <Music class="h-6 w-6 text-primary" />
            </div>
          {/if}
          
          <div class="flex-1 overflow-hidden">
            <h3 class="truncate text-lg font-semibold text-primary">
              {result.title}
            </h3>
            <p class="text-sm text-muted-foreground">
              by <strong>{result.creator.name}</strong>
            </p>
            <p class="text-xs text-muted-foreground">@{result.creator.handle}</p>
          </div>
        </div>

        <Separator />
        
        <!-- Release metadata -->
        <div class="flex flex-wrap gap-1.5">
          <Badge variant="secondary">
            {result.type || "Release"}
          </Badge>
          
          {#if result.release_date}
            <Badge variant="outline">
              {formatDate(result.release_date)}
            </Badge>
          {/if}
          
          
          {#if result.label}
            <Badge variant="outline">
              Label: {result.label}
            </Badge>
          {/if}
        </div>
        
        <!-- Tags section -->
        {#if result.tags?.length > 0}
          <div class="flex flex-wrap gap-1.5">
            {#each result.tags.slice(0, 3) as tag}
              <Badge variant="outline" class="flex items-center gap-1">
                <Tag class="h-3 w-3" />
                {tag.name}
              </Badge>
            {/each}
            {#if result.tags.length > 3}
              <Badge variant="outline">+{result.tags.length - 3} more</Badge>
            {/if}
          </div>
        {/if}
        
        <!-- ID section -->
         <Badge variant="outline" class="max-w-xs font-mono text-muted-foreground hover:text-accent-foreground" onclick={() => {
          navigator.clipboard.writeText(result.id);
          toast({
            title: "ID copied to clipboard",
            description: result.id,
            duration: 2000,
            variant: "default",
          });
        }}>
            <p class="truncate">uid: {result.id}</p>
        </Badge>

      
      </div>
      
      {#if showFullResult}
      <div class="border-foreground-muted mt-4 border-t pt-4 transition-all">
        <DocumentViewer document={result as unknown as Record<string, unknown>} />
        </div>
      {/if}
    </div>
<script lang="ts">
import { Button } from "$lib/components/ui/button";
import { useToast } from "$lib/stores/toast";
import { getOptimizedImageUrl } from "$lib/utils/image";
import { type CreateCatalogLink, createCatalogLink } from "$lib/utils/link";
import type { TrackHit } from "@catalogworks/search-utils/hits";
import { Clock, Link, Music, Tag } from "@lucide/svelte";
import DocumentViewer from "./DocumentViewer.svelte";
import Image from "./Image.svelte";
import Badge from "./ui/badge/badge.svelte";
import Separator from "./ui/separator/separator.svelte";

// Props
interface TrackSearchResultProps {
  result: TrackHit;
  indexUid: string;
  showFullResult?: boolean;
  showImage?: boolean;
}

let {
  result,
  indexUid,
  showFullResult = $bindable(),
  showImage = $bindable(),
}: TrackSearchResultProps = $props();

const { toast } = useToast();

function getImageURL(): string {
  try {
    if (!result || !showImage) return "";

    if (!result.arweave_tx_id_artwork) return "";

    return getOptimizedImageUrl({
      imageUri: result.arweave_tx_id_artwork,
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

  const trackOptions: CreateCatalogLink = {
    documentType: "tracks" as const,
    trackRequiredFields: {
      short_url: result.short_url,
      creator_id: result.artist_id,
      creator_handle: result.artist.handle,
      release_short_url: result.releases[0]?.short_url,
    },
    isDev: result.chain_id === 84532,
  };

  return createCatalogLink(trackOptions);
}

function formatDate(dateString: string | Date): string {
  if (!dateString) return "";

  const date = new Date(dateString);
  return date.toLocaleDateString();
}

function formatDuration(seconds: string | number): string {
  if (!seconds) return "";

  const totalSeconds = Number(seconds);
  const minutes = Math.floor(totalSeconds / 60);
  const remainingSeconds = Math.floor(totalSeconds % 60);

  return `${minutes}:${remainingSeconds.toString().padStart(2, "0")}`;
}

let imageURL = $derived(getImageURL());
</script>
    
    <div class="mb-4 overflow-hidden rounded-md border bg-card p-4 shadow-sm transition-shadow duration-200 hover:shadow-md">
      <div class="flex flex-col space-y-3">
        <!-- Header with index type badge and status -->
        <div class="flex items-center justify-between">
          <div class="flex items-center gap-2">
            <Badge variant="default" class="bg-primary/90 font-semibold text-primary-foreground">
              {indexUid}
            </Badge>
            
            {#if result.private}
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
        
        <!-- Track info section -->
        <div class="flex gap-3">
          {#if imageURL && imageURL !== ''}
            <Image 
              src={imageURL} 
              alt={result.title || "Track artwork"}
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
               {#if result.collaborators && result.collaborators.length > 0}
               by
                {#each result.collaborators as collaborator, index}
                  {#if index > 0}, {/if}
                  <strong>{collaborator.name}</strong>
                {/each}
                {:else}
              by <strong>{result.artist.name}</strong>
                {/if}
            </p>
            
            {#if result.duration}
              <p class="flex items-center gap-1 text-xs text-muted-foreground">
                <Clock class="h-3 w-3" />
                {formatDuration(result.duration)}
                {#if result.bpm}
                  <span class="mx-1">•</span>
                  {result.bpm} BPM
                {/if}
              </p>
            {/if}
          </div>
        </div>
        
        <!-- Release info if available -->
        {#if result.releases?.length > 0}
          <div class="flex flex-col text-sm">
            <span class="text-xs font-medium text-muted-foreground">Release:</span>
            <span class="text-sm">
              {result.releases[0].title}
              {#if result.track_number}
                <span class="ml-1 text-xs text-muted-foreground">
                  (Track {result.track_number})
                </span>
              {/if}
            </span>
          </div>
        {/if}
        
        <Separator />

        <!-- Track metadata -->
        <div class="flex flex-wrap gap-1.5">
          {#if result.release_date}
            <Badge variant="outline">
              {formatDate(result.release_date)}
            </Badge>
          {/if}
          
          {#if result.tags?.length > 0}
            {#each result.tags.slice(0, 3) as tag}
              <Badge variant="outline" class="flex items-center gap-1">
                <Tag class="h-3 w-3" />
                {tag.name}
              </Badge>
            {/each}
            {#if result.tags.length > 3}
              <Badge variant="outline">+{result.tags.length - 3} more</Badge>
            {/if}
          {/if}
        </div>
        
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
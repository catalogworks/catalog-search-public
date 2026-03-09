<script lang="ts">
import { Button } from "$lib/components/ui/button";
import { useToast } from "$lib/stores/toast";
import { createCatalogLink } from "$lib/utils/link";
import type { TagHit } from "@catalogworks/search-utils/hits";
import { Disc, Link, Music, Tag as TagIcon } from "@lucide/svelte";
import DocumentViewer from "./DocumentViewer.svelte";
import Badge from "./ui/badge/badge.svelte";

// Props
interface TagSearchResultProps {
  result: TagHit;
  indexUid: string;
  showFullResult?: boolean;
  showImage?: boolean;
}

let {
  result,
  indexUid,
  showFullResult = $bindable(),
  showImage = $bindable(), // Not used for tags, but kept for consistency
}: TagSearchResultProps = $props();

const { toast } = useToast();

function getURL(): string {
  if (!result) return "";

  return createCatalogLink({
    documentType: "tags",
    tagRequiredFields: {
      id: result.id,
      name: result.name,
    },
    isDev: false, // Tags don't have a chain_id property to check
  });
}

// Calculate counts for different environments
function getTracksCount(): number {
  const isDev = false; // You might need to adjust this logic based on your app
  return isDev
    ? Number(result.tracks_total_count_public_dev || 0)
    : Number(result.tracks_total_count_public_prod || 0);
}

function getReleasesCount(): number {
  const isDev = false; // You might need to adjust this logic based on your app
  return isDev
    ? Number(result.releases_total_count_public_dev || 0)
    : Number(result.releases_total_count_public_prod || 0);
}
</script>
    
    <div class="mb-4 overflow-hidden rounded-md border bg-card p-4 shadow-sm transition-shadow duration-200 hover:shadow-md">
      <div class="flex flex-col space-y-3">
        <!-- Header with index type badge -->
        <div class="flex items-center justify-between">
          <Badge variant="default" class="bg-primary/90 font-semibold text-primary-foreground">
            {indexUid}
          </Badge>
          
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
        
        <!-- Tag info section -->
        <div class="flex items-center gap-3">
          <div class="flex h-12 w-12 flex-shrink-0 items-center justify-center rounded-full bg-primary/10">
            <TagIcon class="h-6 w-6 text-primary" />
          </div>
          
          <div class="overflow-hidden">
            <h3 class="truncate text-lg font-semibold text-primary">
              #{result.name}
            </h3>
            
            <div class="flex flex-wrap items-center gap-2">
              <Badge variant="secondary" class="flex items-center gap-1">
                <Music class="h-3 w-3" />
                {getTracksCount()} tracks
              </Badge>
              
              <Badge variant="secondary" class="flex items-center gap-1">
                <Disc class="h-3 w-3" />
                {getReleasesCount()} releases
              </Badge>
            </div>
          </div>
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
        
        <!-- Recent content -->
        {#if result.tracks?.length > 0 || result.releases?.length > 0}
          <div class="border-t border-border/30 pt-2">
            {#if result.tracks?.length > 0}
              <div class="mb-2">
                <p class="mb-1 text-xs font-medium text-muted-foreground">Recent tracks:</p>
                <div class="space-y-1">
                  {#each result.tracks.slice(0, 2) as track}
                    <div class="flex items-center gap-1 text-xs">
                      <Music class="h-3 w-3 text-muted-foreground" />
                      <span class="truncate">{track.title}</span>
                    </div>
                  {/each}
                  {#if result.tracks.length > 2}
                    <div class="text-xs text-muted-foreground">
                      +{result.tracks.length - 2} more tracks
                    </div>
                  {/if}
                </div>
              </div>
            {/if}
            
            {#if result.releases?.length > 0}
              <div>
                <p class="mb-1 text-xs font-medium text-muted-foreground">Recent releases:</p>
                <div class="space-y-1">
                  {#each result.releases.slice(0, 2) as release}
                    <div class="flex items-center gap-1 text-xs">
                      <Disc class="h-3 w-3 text-muted-foreground" />
                      <span class="truncate">{release.title}</span>
                      <span class="text-xs text-muted-foreground">({release.type})</span>
                    </div>
                  {/each}
                  {#if result.releases.length > 2}
                    <div class="text-xs text-muted-foreground">
                      +{result.releases.length - 2} more releases
                    </div>
                  {/if}
                </div>
              </div>
            {/if}
          </div>
        {/if}
        

      </div>
      
      {#if showFullResult}
        <div class="border-foreground-muted mt-4 border-t pt-4 transition-all">
          <DocumentViewer document={result as unknown as Record<string, unknown>} />
        </div>
      {/if}
    </div>
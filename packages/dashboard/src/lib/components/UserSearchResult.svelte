<script lang="ts">
import { Button } from "$lib/components/ui/button";
import { useToast } from "$lib/stores/toast";
import { getOptimizedImageUrl } from "$lib/utils/image";
import { createCatalogLink } from "$lib/utils/link";
import type { UserHit } from "@catalogworks/search-utils/hits";
import { Link, User } from "@lucide/svelte";
import DocumentViewer from "./DocumentViewer.svelte";
import Image from "./Image.svelte";
import Badge from "./ui/badge/badge.svelte";

// Props
interface UserSearchResultProps {
  result: UserHit;
  indexUid: string;
  showFullResult?: boolean;
  showImage?: boolean;
}

let {
  result,
  indexUid,
  showFullResult = $bindable(),
  showImage = $bindable(),
}: UserSearchResultProps = $props();

const { toast } = useToast();

function getImageURL(): string {
  try {
    if (!result || !showImage) return "";

    if (!result.picture_uri) return "";

    return getOptimizedImageUrl({
      imageUri: result.picture_uri,
      options: {
        quality: 2,
        width: 40,
        height: 40,
        imageFit: "cover",
        optimizer: "image",
      },
      isAvatar: true,
    });
  } catch (error) {
    return "";
  }
}

function getURL(): string {
  if (!result) return "";

  return createCatalogLink({
    documentType: "users",
    userRequiredFields: {
      id: result.id,
      handle: result.handle,
    },
    isDev: !!result.is_dev,
  });
}

let imageURL = $derived(getImageURL());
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
        
        <!-- User info section -->
        <div class="flex items-center gap-3">
          {#if imageURL && imageURL !== ''}
            <Image 
              src={imageURL} 
              alt={result.name || "User"}
              class="h-16 w-16 flex-shrink-0 rounded-full" 
            />
          {:else}
            <div class="flex h-16 w-16 flex-shrink-0 items-center justify-center rounded-full bg-primary/10">
              <User class="h-8 w-8 text-primary" />
            </div>
          {/if}
          
          <div class="overflow-hidden">
            <h3 class="truncate text-lg font-semibold text-primary">
              {result.name}
            </h3>
            <p class="truncate text-sm text-muted-foreground">@{result.handle}</p>
          </div>
        </div>
        
        <!-- User metadata -->
        <div class="flex flex-wrap gap-1.5">
          {#if result.isArtist}
            <Badge variant="secondary">Artist</Badge>
          {/if}
          {#if result.is_label}
            <Badge variant="secondary">Label</Badge>
          {/if}
          <Badge variant="outline">
            {result.releases?.length || 0} releases
          </Badge>
          <Badge variant="outline">
            {result.tracks?.length || 0} tracks
          </Badge>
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
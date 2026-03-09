<script lang="ts">
import { Button } from "$lib/components/ui/button";
import { useToast } from "$lib/stores/toast";
import { getOptimizedImageUrl } from "$lib/utils/image";
import { type CreateCatalogLink, createCatalogLink } from "$lib/utils/link";
import { Link } from "@lucide/svelte";
import DocumentViewer from "./DocumentViewer.svelte";
import Image from "./Image.svelte";
import Badge from "./ui/badge/badge.svelte";

// Props
interface SearchResultProps {
  result: Record<string, unknown>;
  indexUid: string;
  showFullResult?: boolean;
  showImage?: boolean;
}

let {
  result,
  indexUid,
  showFullResult = $bindable(),
  showImage = $bindable(),
}: SearchResultProps = $props();

const { toast } = useToast();

// Determine which fields to show in the summary
// Priority: id, title, name, description, content (or similar fields)
function getPriorityFields(): string[] {
  if (!result) return [];

  // Common id fields
  const idFields = ["id", "uid", "_id", "key"];

  // Common title/name fields
  const nameFields = ["title", "name", "heading", "subject", "label"];

  // Common content/description fields
  const contentFields = [
    "description",
    "content",
    "body",
    "text",
    "summary",
    "excerpt",
  ];

  // URL/path fields
  const urlFields = ["url", "path", "link", "href"];

  // Date fields
  const dateFields = [
    "date",
    "created_at",
    "updated_at",
    "createdAt",
    "updatedAt",
    "timestamp",
  ];

  // Build the list of available priority fields
  const resultKeys = Object.keys(result);

  const availableIdFields = idFields.filter((field) =>
    resultKeys.includes(field),
  );
  const availableNameFields = nameFields.filter((field) =>
    resultKeys.includes(field),
  );
  const availableContentFields = contentFields.filter((field) =>
    resultKeys.includes(field),
  );
  const availableUrlFields = urlFields.filter((field) =>
    resultKeys.includes(field),
  );
  const availableDateFields = dateFields.filter((field) =>
    resultKeys.includes(field),
  );

  // Combine with priority
  return [
    ...availableIdFields,
    ...availableNameFields,
    ...availableContentFields,
    ...availableUrlFields,
    ...availableDateFields,
  ];
}

function getImageURL(): string {
  try {
    if (!result) return "";

    if (!showImage) return "";

    if (indexUid === "users") {
      const req = result as { picture_uri: string | null };
      if (!req.picture_uri) return "";
      return getOptimizedImageUrl({
        imageUri: req.picture_uri,
        options: {
          quality: 2,
          width: 40,
          height: 40,
          imageFit: "cover",
          optimizer: "image",
        },
        isAvatar: true,
      });
    }

    if (indexUid === "tracks") {
      const req = result as { arweave_tx_id_artwork: string | null };
      if (!req.arweave_tx_id_artwork) return "";
      return getOptimizedImageUrl({
        imageUri: req.arweave_tx_id_artwork,
        options: {
          quality: 2,
          width: 40,
          height: 40,
          imageFit: "cover",
          optimizer: "image",
        },
        isAvatar: false,
      });
    }

    if (indexUid === "releases") {
      const req = result as { artwork_uri: string | null };
      if (!req.artwork_uri) return "";
      return getOptimizedImageUrl({
        imageUri: req.artwork_uri,
        options: {
          quality: 2,
          width: 40,
          height: 40,
          imageFit: "cover",
          optimizer: "image",
        },
        isAvatar: false,
      });
    }

    return "";
  } catch (error) {
    return "";
  }
}

function getURL(): string {
  if (!result) return "";
  if (!indexUid) return "";

  // Initialize options object with common fields
  const options: Partial<CreateCatalogLink> = {
    documentType: indexUid as CreateCatalogLink["documentType"],
    isDev: !!(result && result.chain_id === 84532),
  };

  // Set the appropriate required fields based on index type
  if (indexUid === "users" && result.id && result.handle) {
    options.userRequiredFields = {
      id: result.id as string,
      handle: result.handle as string,
    };
  } else if (indexUid === "releases" && result.short_url && result.creator) {
    options.releaseRequiredFields = {
      short_url: result.short_url as string,
      creator_id: (result.creator as Record<string, unknown>).id as string,
      creator_handle: (result.creator as Record<string, unknown>)
        .handle as string,
    };
  } else if (indexUid === "tags" && result.id && result.name) {
    options.tagRequiredFields = {
      id: result.id as string,
      name: result.name as string,
    };
  } else if (indexUid === "tracks" && result.short_url && result.artist_id) {
    const trackOptions: CreateCatalogLink["trackRequiredFields"] = {
      short_url: result.short_url as string,
      creator_id: result.artist_id as string,
      creator_handle: (result.artist as Record<string, unknown>)
        .handle as string,
    };

    // Add release info if available
    if (
      result.releases &&
      Array.isArray(result.releases) &&
      result.releases.length > 0
    ) {
      trackOptions.release_short_url = (
        result.releases[0] as Record<string, unknown>
      ).short_url as string;
    }

    options.trackRequiredFields = trackOptions;
  }

  return createCatalogLink(options as CreateCatalogLink);
}

let priorityFields = $derived<string[]>(getPriorityFields());

// Get a display value for a field
function getDisplayValue(field: string): string {
  if (!result || result[field] === undefined) return "";

  const value = result[field];

  if (value === null) return "null";

  if (typeof value === "object") {
    return Array.isArray(value) ? `[Array: ${value.length} items]` : "{Object}";
  }

  // Truncate strings if they're too long
  if (typeof value === "string" && value.length > 150) {
    return `${value.substring(0, 147)}...`;
  }

  // Format dates if they look like dates
  if (
    field.includes("date") ||
    field.includes("Date") ||
    field.includes("At")
  ) {
    const date = new Date(value as string | number);
    if (!Number.isNaN(date.getTime())) {
      return date.toLocaleString();
    }
  }

  return String(value);
}

let imageURL = $derived<string>(getImageURL());
</script>
  
  <div class="mb-4 overflow-hidden rounded-md border p-4 shadow-sm transition-shadow duration-200 hover:shadow-md">
    <h3 class="mb-1 truncate pb-2 text-xl font-semibold text-primary">
      {#if priorityFields.length > 0 && (priorityFields[0] !== 'id' || priorityFields.length === 1)}
        {getDisplayValue(priorityFields[0])}
      {:else if priorityFields.length > 1}
        {getDisplayValue(priorityFields[1])}
      {:else}
        Result from {indexUid}
      {/if}
    </h3>
    
    <div class="mb-3 text-xs text-muted-foreground">
      <Badge variant="outline" class="font-mono" >
        {indexUid}
      </Badge>
      {#if priorityFields.includes('id')}
       <Badge variant="outline" class="max-w-xs font-mono text-muted-foreground hover:text-accent-foreground" onclick={
        // copy to clipboard
        (e) => {
          e.stopPropagation();
          navigator.clipboard.writeText(getDisplayValue('id'));
          toast({
            title: "ID copied to clipboard",
            description: getDisplayValue('id'),
            duration: 2000,
            variant: "default",
          });
        }
       }>
        <p class="truncate">{getDisplayValue('id')}</p>
       </Badge>
      {/if}
    </div>
    
    {#if priorityFields.length > 1 && priorityFields[1] !== 'id'}
      <div class="mb-2 text-sm text-gray-800 dark:text-gray-200">
        {#if priorityFields.length > 2 && !priorityFields[1].includes('id')}
          <strong>{priorityFields[1].charAt(0).toUpperCase() + priorityFields[1].slice(1)}:</strong> 
          {getDisplayValue(priorityFields[1])}
        {/if}
      </div>
    {/if}
    
    {#if priorityFields.length > 2 && priorityFields[2] !== 'id'}
      <div class="mb-3 text-sm text-gray-600 dark:text-gray-400">
        {getDisplayValue(priorityFields[2])}
      </div>
    {/if}

    {#if imageURL && imageURL !== ''}
    <Image 
      src={imageURL} 
      alt="Image"
      class="max-w-32 mb-3 aspect-square max-h-32" 
    />
  {/if}


    
    <div class="mt-2 flex items-center justify-end">
      <div class="text-xs text-muted-foreground">
        {#if result._matchesPosition}
          {Object.keys(result._matchesPosition).length} match{Object.keys(result._matchesPosition).length > 1 ? 'es' : ''}
        {/if}
      </div>
      <Button 
        variant="outline" 
        size="sm"
        onclick={() => showFullResult = !showFullResult}
      >
        {showFullResult ? 'Hide Details' : 'View Details'}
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
        <Link class="mr-1 h-4 w-4" />

        </Button>
    </div>
    
    {#if showFullResult}
      <div class="mt-4 border-t border-gray-200 pt-4 dark:border-gray-700">
        <DocumentViewer document={result} />
      </div>
    {/if}
  </div>
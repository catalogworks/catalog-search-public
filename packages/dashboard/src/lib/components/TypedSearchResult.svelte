<script lang="ts">
import type {
  ReleaseHit,
  TagHit,
  TrackHit,
  UserHit,
} from "@catalogworks/search-utils/hits";
import ReleaseSearchResult from "./ReleaseSearchResult.svelte";
import SearchResult from "./SearchResult.svelte";
import TagSearchResult from "./TagSearchResult.svelte";
import TrackSearchResult from "./TrackSearchResult.svelte";
import UserSearchResult from "./UserSearchResult.svelte";

// Props
interface TypedSearchResultProps {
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
}: TypedSearchResultProps = $props();

// Determine the type based on indexUid
function isUserHit(obj: unknown): obj is UserHit {
  return indexUid === "users";
}

function isReleaseHit(obj: unknown): obj is ReleaseHit {
  return indexUid === "releases";
}

function isTrackHit(obj: unknown): obj is TrackHit {
  return indexUid === "tracks";
}

function isTagHit(obj: unknown): obj is TagHit {
  return indexUid === "tags";
}
</script>
    
    {#if isUserHit(result)}
      <UserSearchResult 
        result={result} 
        indexUid={indexUid}
        bind:showFullResult={showFullResult}
        bind:showImage={showImage}
      />
    {:else if isReleaseHit(result)}
      <ReleaseSearchResult 
        result={result} 
        indexUid={indexUid}
        bind:showFullResult={showFullResult}
        bind:showImage={showImage}
      />
    {:else if isTrackHit(result)}
      <TrackSearchResult 
        result={result} 
        indexUid={indexUid}
        bind:showFullResult={showFullResult}
        bind:showImage={showImage}
      />
    {:else if isTagHit(result)}
      <TagSearchResult 
        result={result} 
        indexUid={indexUid}
        bind:showFullResult={showFullResult}
        bind:showImage={showImage}
      />
    {:else}
      <!-- Fallback to the generic SearchResult component -->
      <SearchResult 
        result={result} 
        indexUid={indexUid}
        bind:showFullResult={showFullResult}
        bind:showImage={showImage}
      />
    {/if}
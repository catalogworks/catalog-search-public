<script lang="ts">
import {
  type MultiSearchResult,
  searchAllIndexes,
} from "$lib/services/multisearch";
import { indexes } from "$lib/stores/indexes";

import { Button } from "$lib/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "$lib/components/ui/card";
import { Checkbox } from "$lib/components/ui/checkbox";
import { Input } from "$lib/components/ui/input";
import { Label } from "$lib/components/ui/label";
import * as Select from "$lib/components/ui/select/index.js";
import { Skeleton } from "$lib/components/ui/skeleton";
import { useToast } from "$lib/components/ui/toast";

import TypedSearchResult from "$lib/components/TypedSearchResult.svelte";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "$lib/components/ui/collapsible";
import { meilisearchReady } from "$lib/stores/meilisearch-ready";
import { ChevronsUpDown, Search } from "@lucide/svelte";

const { toast } = useToast();

// Search state
let searchQuery = $state("");
let isSearching = $state(false);
let searchResults = $state<MultiSearchResult[]>([]);
let totalHits = $state(0);
let processingTime = $state(0);

// Pagination
let limit = $state(10);
let selectedIndexes = $state<string[]>([]);
let expandedResults = $state<Record<string, boolean>>({});

// Image option
let showImage = $state(true);

// Selected index for filtering
let selectedIndexFilter = $state("all");

// Index query filters
let indexSpecificFilters = $state<Record<string, string>>({});
let isAdvancedExpanded = $state(false);

const limitOptions = [
  { value: "5", label: "5 results per index" },
  { value: "10", label: "10 results per index" },
  { value: "25", label: "25 results per index" },
  { value: "50", label: "50 results per index" },
  { value: "100", label: "100 results per index" },
  { value: "200", label: "200 results per index" },
  { value: "500", label: "500 results per index" },
  { value: "1000", label: "1000 results per index (ouch!)" },
];

let limitText = $derived(
  limitOptions.find((option) => Number(option.value) === limit)?.label ??
    "10 results per index",
);

$effect(() => {
  if ($meilisearchReady) {
    selectedIndexes = $indexes.map((index) => index.uid);
  }
});

async function handleSearch() {
  if (!searchQuery.trim()) return;

  isSearching = true;
  try {
    // Only search selected indexes
    const filteredIndexes = $indexes.filter((index) =>
      selectedIndexes.includes(index.uid),
    );

    const results = await searchAllIndexes(
      searchQuery,
      filteredIndexes,
      {
        limit,
      },
      indexSpecificFilters,
    );

    searchResults = results.results;
    processingTime = results.processingTimeMs || 0;

    // Calculate total hits across all indexes
    totalHits = searchResults.reduce(
      (sum, result) => sum + (result.estimatedTotalHits || 0),
      0,
    );

    // Initialize expanded state for all results
    expandedResults = {};

    const element = document.querySelector(
      "#search-results-header",
    ) as HTMLDivElement;
    if (element) {
      element.scrollIntoView({ behavior: "smooth" });
    }
  } catch (error) {
    toast({
      title: "Search Error",
      description: `Failed to search: ${(error as Error).message}`,
      variant: "destructive",
    });
  } finally {
    isSearching = false;
  }
}

function toggleIndexSelection(indexUid: string, checked: boolean) {
  if (checked) {
    selectedIndexes = [...selectedIndexes, indexUid];
  } else {
    selectedIndexes = selectedIndexes.filter((uid) => uid !== indexUid);
  }
}

function selectAllIndexes(checked: boolean) {
  selectedIndexes = checked ? $indexes.map((index) => index.uid) : [];
}

function updateLimit(value: string) {
  limit = Number(value);
}

function toggleShowImage(checked: boolean) {
  showImage = checked;
}

// Filtered results based on selected index filter

let filteredResults = $derived(
  selectedIndexFilter === "all"
    ? searchResults
    : searchResults.filter((result) => result.indexUid === selectedIndexFilter),
);

// Get all results flattened into a single array for display

let allResults = $derived(
  filteredResults.flatMap((result) =>
    result.hits.map((hit) => ({ ...hit, _indexUid: result.indexUid })),
  ),
);

// Generate select options for index filtering
let indexFilterOptions = $derived([
  { value: "all", label: "All Indexes" },
  ...searchResults.map((result) => ({
    value: result.indexUid,
    label: `${result.indexUid} (${result.estimatedTotalHits})`,
  })),
]);

// Get the trigger text for the index filter select
let triggerContent = $derived(
  indexFilterOptions.find((option) => option.value === selectedIndexFilter)
    ?.label ?? "All Indexes",
);
</script>

<div class="mx-auto max-w-6xl space-y-6">
  <div class="flex items-center justify-between">
    <h1 class="text-3xl font-bold tracking-tight">Global Search</h1>
  </div>

  <Card class="flex h-[calc(100vh-240px)] flex-col">
    <CardHeader>
      <CardTitle>Search Across Indexes</CardTitle>
      <CardDescription>
        Search through all your documents in multiple indexes at once
      </CardDescription>
    </CardHeader>
    <CardContent class="overflow-auto">
      <div class="grid grid-cols-1 gap-4">
        <div class="flex flex-col gap-2">
          <Label for="search-query" class="flex items-center">
            <Search class="mr-2 h-4 w-4" />Search Query
          </Label>
          <div class="flex gap-2">
            <Input
              id="search-query"
              type="text"
              placeholder="Enter search query..."
              autocomplete="off"
              bind:value={searchQuery}
              class="flex-1"
              onkeydown={(e) => {
                if (e.key === "Enter") {
                  handleSearch();
                }
              }}
            />
            <Button
              onclick={handleSearch}
              disabled={isSearching || !searchQuery.trim()}
            >
              {isSearching ? "Searching..." : "Search"}
            </Button>
          </div>
        </div>

        <div>
          <p class="mb-2 text-sm font-medium">Select Indexes</p>
          <div class="space-y-2 rounded-md border p-4">
            <div class="flex items-center space-x-2 border-b pb-2">
              <Checkbox
                id="select-all"
                checked={selectedIndexes.length === $indexes.length}
                onCheckedChange={(checked) => selectAllIndexes(!!checked)}
              />
              <Label for="select-all" class="cursor-pointer font-medium">
                Select All Indexes
              </Label>
            </div>

            <div class="grid grid-cols-1 gap-2 md:grid-cols-2 lg:grid-cols-3">
              {#each $indexes as index}
                <div class="flex items-center space-x-2">
                  <Checkbox
                    id={`index-${index.uid}`}
                    checked={selectedIndexes.includes(index.uid)}
                    onCheckedChange={(checked) =>
                      toggleIndexSelection(index.uid, !!checked)}
                  />
                  <Label for={`index-${index.uid}`} class="cursor-pointer">
                    {index.uid}
                  </Label>
                </div>
              {/each}
            </div>
          </div>
        </div>

        <div>
          <p class="mb-2 text-sm font-medium">Search Options</p>
          <div class="space-y-4 overflow-y-auto rounded-md border p-4">
            <div>
              <Label for="results-limit" class="mb-2 block"
                >Results per Index</Label
              >
              <Select.Root
                type="single"
                name="resultsLimit"
                value={String(limit)}
                onValueChange={updateLimit}
              >
                <Select.Trigger class="w-full" id="results-limit">
                  {limitText}
                </Select.Trigger>
                <Select.Content>
                  <Select.Group>
                    <Select.GroupHeading>Results Count</Select.GroupHeading>
                    {#each limitOptions as option}
                      <Select.Item value={option.value} label={option.label}>
                        {option.label}
                      </Select.Item>
                    {/each}
                  </Select.Group>
                </Select.Content>
              </Select.Root>
            </div>

            <div class="flex items-center space-x-2">
              <Checkbox
                id="show-image"
                checked={showImage}
                onCheckedChange={(checked) => toggleShowImage(!!checked)}
              />
              <Label for="show-image" class="cursor-pointer">Show Images</Label>
            </div>

            <Collapsible
              bind:open={isAdvancedExpanded}
              onOpenChange={(open) => (isAdvancedExpanded = open)}
            >
              <div class="flex items-center justify-between">
                <p class="mb-2 text-sm font-medium">Advanced Search Options</p>
                <CollapsibleTrigger>
                  <Button variant="ghost" size="sm" class="h-8 px-2">
                    {isAdvancedExpanded ? "Hide" : "Show"} Advanced Options
                    <ChevronsUpDown class="ml-2 h-4 w-4" />
                  </Button>
                </CollapsibleTrigger>
              </div>

              <CollapsibleContent>
                <div class="mt-2 space-y-4 rounded-md border p-4">
                  <div
                    class="mb-2 flex h-8 flex-row items-center justify-between"
                  >
                    <Label class="block">Index-Specific Filters</Label>
                    {#if Object.keys(indexSpecificFilters).some((key) => indexSpecificFilters[key])}
                      <Button
                        variant="outline"
                        size="sm"
                        onclick={() => (indexSpecificFilters = {})}
                        class="h-8 text-xs"
                      >
                        Clear All
                      </Button>
                    {/if}
                  </div>
                  <p class="mb-4 text-xs text-muted-foreground">
                    Optionally provide custom filter expressions for specific
                    indexes. These will be applied in addition to the main
                    query.
                  </p>

                  {#each selectedIndexes as indexUid}
                    <div class="mb-2">
                      <Label
                        for={`filter-${indexUid}`}
                        class="mb-1 block text-xs"
                      >
                        {indexUid}
                      </Label>
                      <Input
                        id={`filter-${indexUid}`}
                        type="text"
                        placeholder={`Filter for ${indexUid} (e.g. "title = 'example'")`}
                        value={indexSpecificFilters[indexUid] || ""}
                        oninput={(e) =>
                          (indexSpecificFilters[indexUid] =
                            e.currentTarget.value)}
                        class="mb-2"
                      />
                    </div>
                  {/each}

                  {#if selectedIndexes.length === 0}
                    <p class="text-xs italic text-muted-foreground">
                      Select at least one index above to configure
                      index-specific queries.
                    </p>
                  {/if}
                </div>
              </CollapsibleContent>
            </Collapsible>
          </div>
        </div>
      </div></CardContent
    >
  </Card>

  {#if searchResults.length > 0}
    <Card>
      <CardHeader>
        <div
          class="flex items-center justify-between"
          id="search-results-header"
        >
          <div>
            <CardTitle>Search Results</CardTitle>
            <CardDescription>
              Found {totalHits} results in {processingTime}ms
              {#if Object.keys(indexSpecificFilters).some((key) => indexSpecificFilters[key])}
                <span class="mt-1 block text-xs italic">
                  Using custom filters for {Object.keys(
                    indexSpecificFilters
                  ).filter((key) => indexSpecificFilters[key]).length} index(es)
                </span>
              {/if}
            </CardDescription>
          </div>

          {#if searchResults.length > 1}
            <Select.Root
              type="single"
              name="indexFilter"
              bind:value={selectedIndexFilter}
            >
              <Select.Trigger class="w-[180px]">
                {triggerContent}
              </Select.Trigger>
              <Select.Content>
                <Select.Group>
                  <Select.GroupHeading>Filter by Index</Select.GroupHeading>
                  {#each indexFilterOptions as option}
                    <Select.Item value={option.value} label={option.label}>
                      {option.label}
                      {#if option.value !== "all" && indexSpecificFilters[option.value]}
                        <span class="ml-1 text-xs">(filtered)</span>
                      {/if}
                    </Select.Item>
                  {/each}
                </Select.Group>
              </Select.Content>
            </Select.Root>
          {/if}
        </div>
      </CardHeader>
      <CardContent>
        {#if isSearching}
          <div class="space-y-4">
            {#each Array(3) as _}
              <Skeleton class="h-32 w-full" />
            {/each}
          </div>
        {:else if allResults.length === 0}
          <div class="py-8 text-center">
            <p class="text-muted-foreground">
              No results found for "{searchQuery}".
            </p>
          </div>
        {:else}
          <div class="space-y-4">
            {#each allResults as result, i}
              <TypedSearchResult
                {result}
                indexUid={result._indexUid}
                bind:showFullResult={
                  expandedResults[`${result._indexUid}-${i}`]
                }
                bind:showImage
              />
            {/each}
          </div>
        {/if}
      </CardContent>
    </Card>
  {:else if isSearching}
    <Card>
      <CardContent class="py-8">
        <div class="text-center">
          <Skeleton class="h-32 w-full" />
          <p class="mt-4 text-muted-foreground">Searching...</p>
        </div>
      </CardContent>
    </Card>
  {/if}
</div>

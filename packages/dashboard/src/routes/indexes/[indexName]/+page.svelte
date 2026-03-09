<script lang="ts">
import { goto } from "$app/navigation";
import { page } from "$app/state";
import {
  getDocuments,
  getIndex,
  getSettings,
  search,
} from "$lib/services/meilisearch";
import type { Index, Settings as MeiliSettings } from "meilisearch";

import { Badge } from "$lib/components/ui/badge";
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
import { Skeleton } from "$lib/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "$lib/components/ui/table";
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "$lib/components/ui/tabs";
import { useToast } from "$lib/components/ui/toast";

import DocumentViewer from "$lib/components/DocumentViewer.svelte";
import { meilisearchReady } from "$lib/stores/meilisearch-ready";

const { toast } = useToast();

let index = $state<Index | null>(null);
let indexSettings = $state<MeiliSettings | null>(null);
let documents = $state<any[]>([]);
let searchResults = $state<any[]>([]);

let searchQuery = $state<string>("");
let isLoading = $state<boolean>(true);
let isSearching = $state<boolean>(false);
let documentKeys = $state<string[]>([]);
const pagination = {
  limit: 10,
  offset: 0,
};

let selectedDocument = $state<any>(null);
let showDocumentDetail = $state<boolean>(false);

let indexName = $derived(page.params.indexName);

async function loadIndexData() {
  if (!indexName) return;

  try {
    index = await getIndex(indexName);

    const [docsResult, settingsResult] = await Promise.all([
      getDocuments(indexName, pagination),
      getSettings(indexName),
    ]);

    documents = docsResult.results || [];
    indexSettings = settingsResult;

    // Extract document keys for table headers
    if (documents.length > 0) {
      // For better UX, prioritize common ID fields in the table view
      const priorityKeys = ["id", "uid", "_id", "name", "title"];
      const otherKeys = Object.keys(documents[0]).filter(
        (key) => !priorityKeys.includes(key),
      );
      documentKeys = [
        ...priorityKeys.filter((key) =>
          Object.keys(documents[0]).includes(key),
        ),
        ...otherKeys,
      ];
    }
  } catch (error) {
    toast({
      title: "Error",
      description: `Failed to load index data: ${(error as Error).message}`,
      variant: "destructive",
    });
  } finally {
    isLoading = false;
  }
}

async function handleSearch(): Promise<void> {
  if (!searchQuery.trim() || !indexName) return;

  isSearching = true;

  try {
    const result = await search(indexName, searchQuery, {
      limit: pagination.limit,
    });

    searchResults = result.hits;

    // Update document keys for table headers
    if (searchResults.length > 0) {
      const priorityKeys = ["id", "uid", "_id", "name", "title"];
      const filteredKeys = Object.keys(searchResults[0]).filter(
        (key) => key !== "_matchesPosition",
      );
      const otherKeys = filteredKeys.filter(
        (key) => !priorityKeys.includes(key),
      );
      documentKeys = [
        ...priorityKeys.filter((key) => filteredKeys.includes(key)),
        ...otherKeys,
      ];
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

async function loadMoreDocuments(): Promise<void> {
  if (!indexName) return;

  pagination.offset += pagination.limit;

  try {
    const result = await getDocuments(indexName, pagination);
    documents = [...documents, ...(result.results || [])];
  } catch (error) {
    toast({
      title: "Error",
      description: `Failed to load more documents: ${(error as Error).message}`,
      variant: "destructive",
    });
  }
}

function openDocumentDetail(doc: unknown): void {
  selectedDocument = doc;
  showDocumentDetail = true;
  console.log("Document Detail:", doc);
  console.log("showDocumentDetail:", showDocumentDetail);

  const element = document.getElementById("#document-detail") as HTMLDivElement;
  if (element) {
    element.scrollIntoView({ behavior: "smooth" });
  }
}

function getSimplifiedValue(value: unknown): string {
  if (value === null || value === undefined) return "";
  if (typeof value === "object") {
    return Array.isArray(value) ? `[Array: ${value.length}]` : "{Object}";
  }
  return String(value).length > 30
    ? `${String(value).substring(0, 27)}...`
    : String(value);
}

const activeTab = $derived(page.url.searchParams.get("tab") || "documents");

function changeTab(tab: string) {
  const url = new URL(page.url);
  url.searchParams.set("tab", tab);
  goto(url.toString(), { replaceState: true });
}

$effect(() => {
  if ($meilisearchReady && indexName) {
    loadIndexData();
  }
});
</script>
  
  <div class="mx-auto max-w-7xl space-y-6">
    <div class="flex items-center justify-between">
      <h1 class="text-3xl font-bold tracking-tight">
        Index: {indexName}
      </h1>
      
      <div class="flex gap-2">
        <Button variant="outline">
          <a href="/indexes">Back to Indexes</a>
        </Button>
      </div>
    </div>
    
    {#if isLoading}
      <div class="space-y-4">
        <Skeleton class="h-48 w-full" />
        <Skeleton class="h-64 w-full" />
      </div>
    {:else}
      <Tabs value={activeTab} onValueChange={changeTab}>
        <TabsList class="grid w-full grid-cols-3">
          <TabsTrigger value="documents">Documents</TabsTrigger>
          <TabsTrigger value="settings">Settings</TabsTrigger>
          <TabsTrigger value="search">Search</TabsTrigger>
        </TabsList>
        
        <TabsContent value="documents" class="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Documents</CardTitle>
              <CardDescription>View and manage documents in this index</CardDescription>
            </CardHeader>
            <CardContent>
              {#if documents.length === 0}
                <div class="py-8 text-center">
                  <p class="text-muted-foreground">No documents found in this index.</p>
                </div>
              {:else}
                <div class="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        {#each documentKeys.slice(0, 5) as key}
                          <TableHead>{key}</TableHead>
                        {/each}
                        <TableHead class="text-right">Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {#each documents as doc}
                        <TableRow>
                          {#each documentKeys.slice(0, 5) as key}
                            <TableCell>
                              {getSimplifiedValue(doc[key])}
                            </TableCell>
                          {/each}
                          <TableCell class="text-right">
                            <Button 
                              variant="outline" 
                              size="sm"
                              onclick={() => openDocumentDetail(doc)}
                            >
                              View
                            </Button>
                          </TableCell>
                        </TableRow>
                      {/each}
                    </TableBody>
                  </Table>
                </div>
                
                <div class="mt-4 flex justify-center">
                  <Button variant="outline" onclick={loadMoreDocuments}>
                    Load More Documents
                  </Button>
                </div>
              {/if}
            </CardContent>
          </Card>
          
          {#if showDocumentDetail && selectedDocument}
            <Card>
              <CardHeader>
                <div class="flex justify-between">
                  <CardTitle>Document Details</CardTitle>
                  <Button 
                    variant="ghost" 
                    size="sm" 
                    onclick={() => showDocumentDetail = false}
                  >
                    Close
                  </Button>
                </div>
              </CardHeader>
              <CardContent>
                <DocumentViewer document={selectedDocument} />
              </CardContent>
            </Card>
          {/if}
        </TabsContent>
        
        <TabsContent value="settings" class="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Index Settings</CardTitle>
              <CardDescription>View and modify index configuration</CardDescription>
            </CardHeader>
            <CardContent>
              {#if !indexSettings}
                <div class="py-8 text-center">
                  <p class="text-muted-foreground">No settings found for this index.</p>
                </div>
              {:else}
                <div class="space-y-6">
                  <div>
                    <h3 class="mb-2 text-lg font-medium">Primary Key</h3>
                    <p>{index?.primaryKey || 'Not set'}</p>
                  </div>

                  <div class="space-y-1">
                    <h3 class="mb-2 text-lg font-medium">Ranking Weights</h3>
                    {#if indexSettings.rankingRules && indexSettings.rankingRules.length > 0}
                      <div class="space-y-2">
                        {#each indexSettings.rankingRules as rule, index}
                          <div class="flex items-center gap-3">
                            <div class="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary text-xs font-medium text-primary-foreground">
                              {index + 1}
                            </div>
                            <div class="flex-1 rounded-md border border-muted bg-muted/20 px-3 py-2 text-sm">
                              <span class="font-medium">{rule}</span>
                            </div>
                            <div class="hidden sm:block">
                              <div class="h-1.5 rounded-full bg-muted" style="width: {200 - (index * 20)}px; opacity: {1 - (index * 0.1)}"></div>
                            </div>
                          </div>
                        {/each}
                      </div>
                      <div class="mt-4 text-xs text-muted-foreground">
                        <span class="font-medium">How ranking works:</span> Rules are applied in order, with higher positions having greater priority in determining search results.
                      </div>
                    {:else}
                      <p class="text-muted-foreground">No custom ranking rules</p>
                    {/if}
                  </div>
                  
                  <div>
                    <h3 class="mb-2 text-lg font-medium">Searchable Attributes</h3>
                    {#if indexSettings.searchableAttributes && indexSettings.searchableAttributes.length > 0}
                      <div class="flex flex-wrap gap-2">
                        {#each indexSettings.searchableAttributes as attr}
                          <Badge>{attr}</Badge>
                        {/each}
                      </div>
                    {:else}
                      <p class="text-muted-foreground">All attributes are searchable</p>
                    {/if}
                  </div>
                  
                  <div>
                    <h3 class="mb-2 text-lg font-medium">Filterable Attributes</h3>
                    {#if indexSettings.filterableAttributes && indexSettings.filterableAttributes.length > 0}
                      <div class="flex flex-wrap gap-2">
                        {#each indexSettings.filterableAttributes as attr}
                          <Badge variant="outline">{attr}</Badge>
                        {/each}
                      </div>
                    {:else}
                      <p class="text-muted-foreground">No filterable attributes</p>
                    {/if}
                  </div>
                  
                  <div>
                    <h3 class="mb-2 text-lg font-medium">Sortable Attributes</h3>
                    {#if indexSettings.sortableAttributes && indexSettings.sortableAttributes.length > 0}
                      <div class="flex flex-wrap gap-2">
                        {#each indexSettings.sortableAttributes as attr}
                          <Badge variant="secondary">{attr}</Badge>
                        {/each}
                      </div>
                    {:else}
                      <p class="text-muted-foreground">No sortable attributes</p>
                    {/if}
                  </div>

                  <div>
                    <h3 class="mb-2 text-lg font-medium">Separator Tokens</h3>
                    {#if indexSettings.separatorTokens && indexSettings.separatorTokens.length > 0}
                      <div class="flex flex-wrap gap-2">
                        {#each indexSettings.separatorTokens as attr}
                          <Badge variant="outline">{attr}</Badge>
                        {/each}
                      </div>
                    {:else}
                      <p class="text-muted-foreground">No separator tokens defined</p>
                    {/if}

                    {#if indexSettings.nonSeparatorTokens && indexSettings.nonSeparatorTokens.length > 0}
                      <div class="flex flex-wrap gap-2">
                        {#each indexSettings.nonSeparatorTokens as attr}
                          <Badge variant="outline">{attr}</Badge>
                        {/each}
                      </div>
                    {:else}
                      <p class="text-muted-foreground">No non-separator tokens defined</p>
                    {/if}
                  </div>

                </div>
              {/if}
            </CardContent>
          </Card>
        </TabsContent>
        
        <TabsContent value="search" class="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Search Documents</CardTitle>
              <CardDescription>Search through documents in this index</CardDescription>
            </CardHeader>
            <CardContent>
              <div class="mb-6 flex gap-2">
                <Input 
                  type="text" 
                  placeholder="Enter search query..." 
                  bind:value={searchQuery} 
                  class="flex-1"
                  autocomplete="off"
                  onkeydown={(e) => {
                    if (e.key === 'Enter') {
                      handleSearch();
                    }
                  }}
                />
                <Button 
                  onclick={handleSearch} 
                  disabled={isSearching || !searchQuery.trim()}
                >
                  {isSearching ? 'Searching...' : 'Search'}
                </Button>
              </div>
              
              {#if searchResults.length > 0}
                <div class="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        {#each documentKeys.slice(0, 5) as key}
                          <TableHead>{key}</TableHead>
                        {/each}
                        <TableHead class="text-right">Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {#each searchResults as result}
                        <TableRow>
                          {#each documentKeys.slice(0, 5) as key}
                            <TableCell>
                              {getSimplifiedValue(result[key])}
                            </TableCell>
                          {/each}
                          <TableCell class="text-right">
                            <Button 
                              variant="outline" 
                              size="sm"
                              onclick={() => openDocumentDetail(result)}
                            >
                              View
                            </Button>
                          </TableCell>
                        </TableRow>
                      {/each}
                    </TableBody>
                  </Table>
                </div>
                
                {#if showDocumentDetail && selectedDocument}
                  <div class="mt-4" id="document-detail"> 
                    <Card id="document-detail-card">

                        <CardHeader>
                        <div class="flex justify-between">
                          <CardTitle>Document Details</CardTitle>
                          <Button 
                            variant="ghost" 
                            size="sm" 
                            onclick={() => showDocumentDetail = false}
                          >
                            Close
                          </Button>
                        </div>
                      </CardHeader>
                      <CardContent>
                        <DocumentViewer document={selectedDocument} />
                      </CardContent>
                    </Card>
                  </div>
                {/if}
              {:else if isSearching}
                <div class="py-8 text-center">
                  <p class="text-muted-foreground">Searching...</p>
                </div>
              {:else if searchQuery.trim()}
                <div class="py-8 text-center">
                  <p class="text-muted-foreground">No results found for "{searchQuery}".</p>
                </div>
              {:else}
                <div class="py-8 text-center">
                  <p class="text-muted-foreground">Enter a search query to find documents.</p>
                </div>
              {/if}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    {/if}
  </div>
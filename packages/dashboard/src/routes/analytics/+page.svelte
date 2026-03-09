<!-- src/routes/meilisearch-analytics/+page.svelte -->
<script lang="ts">
import { page } from "$app/state";

import {
  Area,
  AreaChart,
  Axis,
  BarChart,
  Bars,
  Highlight,
  Labels,
  LineChart,
  Svg,
  Tooltip,
} from "layerchart";

// biome-ignore lint/style/useImportType: <explanation>
import * as Chart from "$lib/components/ui/chart/index";

import { onMount } from "svelte";

import { goto } from "$app/navigation";
import Badge from "$lib/components/ui/badge/badge.svelte";
import { Button } from "$lib/components/ui/button";
import * as Card from "$lib/components/ui/card";
import { Input } from "$lib/components/ui/input";
import { Label } from "$lib/components/ui/label";
import * as Select from "$lib/components/ui/select";
import { Skeleton } from "$lib/components/ui/skeleton";
import * as Table from "$lib/components/ui/table";
import * as Tabs from "$lib/components/ui/tabs";
import { ArrowDown, ArrowUp, ArrowUpDown, X } from "@lucide/svelte";

import {
  curveLinear,
  format,
  scaleBand,
  scaleTime,
  scaleUtc,
  select,
} from "d3";

const chartConfig = {
  top5: {
    label: "count",
    color: "#f97316",
  },
  qot: {
    label: "qot",
    color: "#f97316",
  },
} satisfies Chart.ChartConfig;

// Define the analytics data interface
interface SearchQueryStat {
  query: string;
  count: number;
  timestamps: string[];
  indexUid?: string;
}

interface AnalyticsData {
  totalQueries: number;
  uniqueQueries: number;
  timeRange: {
    from: string;
    to: string;
  };
  queries: SearchQueryStat[];
}
// Sort types
type SortField = "query" | "count" | "timestamp";
type SortDirection = "asc" | "desc";

// State
let isLoading = $state(true);
let error = $state<string | null>(null);
let analyticsData = $state<AnalyticsData | null>(null);

let searchInput = $state("");
let sortField = $state<SortField>("count");
let sortDirection = $state<SortDirection>("desc");

// Helper function for sorting queries
function sortQueries(
  a: SearchQueryStat,
  b: SearchQueryStat,
  field: SortField,
  direction: SortDirection,
): number {
  const multiplier = direction === "asc" ? 1 : -1;

  switch (field) {
    case "query":
      return multiplier * a.query.localeCompare(b.query);
    case "count":
      return multiplier * (a.count - b.count);
    case "timestamp": {
      const aTimestamp =
        a.timestamps.length > 0
          ? new Date(a.timestamps[a.timestamps.length - 1]).getTime()
          : 0;
      const bTimestamp =
        b.timestamps.length > 0
          ? new Date(b.timestamps[b.timestamps.length - 1]).getTime()
          : 0;
      return multiplier * (aTimestamp - bTimestamp);
    }
    default:
      return 0;
  }
}

// Toggle sort when clicking a column header
function toggleSort(field: SortField) {
  if (sortField === field) {
    // Toggle direction if already sorting by this field
    sortDirection = sortDirection === "asc" ? "desc" : "asc";
  } else {
    // Set new field and default direction
    sortField = field;
    // Default directions based on column type
    sortDirection = field === "query" ? "asc" : "desc";
  }
}

// Get sort icon for column header
function getSortIcon(field: SortField) {
  if (sortField !== field) {
    return ArrowUpDown;
  }
  return sortDirection === "asc" ? ArrowUp : ArrowDown;
}

let filteredQueries = $derived(
  analyticsData?.queries
    .filter((q) => q.query.toLowerCase().includes(searchInput.toLowerCase()))
    .sort((a, b) => sortQueries(a, b, sortField, sortDirection)) || [],
);
// let filteredQueries = $derived(
//   analyticsData?.queries.filter((q) =>
//     q.query.toLowerCase().includes(searchInput.toLowerCase()),
//   ) || [],
// );

// Chart data derived from analytics data
let topQueriesChartData = $derived(() => {
  console.log("Top Queries Chart Data:", analyticsData);
  if (!analyticsData) return [];

  return analyticsData.queries
    .slice(0, 5) // Top 5 queries
    .map((query) => ({
      name: query.query || "(empty query)",
      value: query.count,
      color: getRandomColor(query.query),
    }));
});

// Helper functions
function getRandomColor(str: string) {
  // Generate a color based on the string
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    hash = str.charCodeAt(i) + ((hash << 5) - hash);
  }

  const hue = Math.abs(hash) % 360;
  return `hsl(${hue}, 70%, 60%)`;
}

function formatDate(dateString: string) {
  const date = new Date(dateString);

  // Format: Apr 4, 2025, 10:30 AM
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "numeric",
    hour12: true,
  }).format(date);
}

function formatTimeRange(timeRange: string): string {
  switch (timeRange) {
    case "1":
      return "Last 24 hours";
    case "7":
      return "Last 7 days";
    case "30":
      return "Last 30 days";
    case "90":
      return "Last 3 months";
    default:
      return `Last ${timeRange} days`;
  }
}

function formatDeploymentLimit(limit: string): string {
  switch (limit) {
    case "1":
      return "Latest deployment";
    case "3":
      return "Last 3 deployments";
    case "5":
      return "Last 5 deployments";
    case "10":
      return "Last 10 deployments";
    default:
      return `Last ${limit} deployments`;
  }
}

function getRelativeDateString(date: Date): string {
  const rtf = new Intl.RelativeTimeFormat("en", { numeric: "auto" });
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();

  const diffSecs = Math.floor(diffMs / 1000);
  const diffMins = Math.floor(diffSecs / 60);
  const diffHours = Math.floor(diffMins / 60);
  const diffDays = Math.floor(diffHours / 24);

  if (diffDays > 0) {
    return rtf.format(-diffDays, "day");
  }
  if (diffHours > 0) {
    return rtf.format(-diffHours, "hour");
  }
  if (diffMins > 0) {
    return rtf.format(-diffMins, "minute");
  }
  return rtf.format(-diffSecs, "second");
}

function getTimeDifference(timestamp: string) {
  const date = new Date(timestamp);
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();

  const diffMinutes = Math.floor(diffMs / (1000 * 60));
  const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
  const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));

  if (diffMinutes < 60) {
    return `${diffMinutes} minute${diffMinutes !== 1 ? "s" : ""} ago`;
  }
  if (diffHours < 24) {
    return `${diffHours} hour${diffHours !== 1 ? "s" : ""} ago`;
  }
  return `${diffDays} day${diffDays !== 1 ? "s" : ""} ago`;
}

// Fetch analytics data
async function fetchAnalytics() {
  isLoading = true;
  error = null;

  try {
    const response = await fetch(
      `/api/analytics?days=${selectTimeRangeValue}&deployments=${selectDeploymentLimitValue}`,
    );

    if (!response.ok) {
      throw new Error(`Error fetching analytics: ${response.statusText}`);
    }

    analyticsData = await response.json();
  } catch (err) {
    console.error("Error fetching analytics:", err);
    error =
      err instanceof Error ? err.message : "Failed to fetch analytics data";
  } finally {
    isLoading = false;
  }
}

function getTimeSeriesData(queries: SearchQueryStat[]) {
  // Group queries by day
  const dateMap = new Map();

  for (const query of queries) {
    for (const timestamp of query.timestamps) {
      const date = new Date(timestamp);
      const dateString = `${date.getFullYear()}-${(date.getMonth() + 1)
        .toString()
        .padStart(2, "0")}-${date.getDate().toString().padStart(2, "0")}`;

      if (!dateMap.has(dateString)) {
        dateMap.set(dateString, 0);
      }

      dateMap.set(dateString, dateMap.get(dateString) + 1);
    }
  }

  // Convert to array and sort by date
  return Array.from(dateMap.entries())
    .map(([dateString, count]) => ({
      date: new Date(dateString),
      count,
    }))
    .sort((a, b) => a.date.getTime() - b.date.getTime());
}

// Fetch data on mount and when parameters change
onMount(() => {
  fetchAnalytics();
  console.log("Analytics data fetched on mount");
  console.log("Analytics data:", analyticsData);
});

$effect(() => {
  if (selectTimeRangeValue || selectDeploymentLimitValue) {
    console.log("analyticsData changed:", analyticsData);
  }
  if (topQueriesChartData) {
    console.log("Top Queries Chart Data:", topQueriesChartData());
  }
});

// Chart data using derived state
let barChartData = $derived(
  analyticsData
    ? analyticsData.queries
        .slice(0, 5) // Top 5 queries
        .map((query) => ({
          name: query.query || "(empty query)",
          value: query.count,
        }))
        .sort((a, b) => b.value - a.value) // Sort by count descending
    : [],
);

let lineChartData = $derived(
  analyticsData ? getTimeSeriesData(analyticsData.queries) : [],
);

// Format the time series data in the format expected by the LineChart component
let formattedLineChartData = $derived(
  lineChartData.map((item) => ({
    date: item.date,
    searches: item.count,
  })),
);

const selectTimeRange = [
  { value: "1", label: "Last 24 hours" },
  { value: "7", label: "Last 7 days" },
  { value: "30", label: "Last 30 days" },
  { value: "90", label: "Last 3 months" },
];

let selectTimeRangeValue = $state("7");
const selectTimeRangeTriggerContent = $derived(
  selectTimeRange.find((i) => i.value === selectTimeRangeValue)?.label ??
    "Select time range",
);

const selectDeploymentLimit = [
  { value: "1", label: "Latest only" },
  { value: "3", label: "Last 3" },
  { value: "5", label: "Last 5" },
  { value: "10", label: "Last 10" },
];

let selectDeploymentLimitValue = $state("3");
const selectDeploymentLimitTriggerContent = $derived(
  selectDeploymentLimit.find((i) => i.value === selectDeploymentLimitValue)
    ?.label ?? "Select deployment limit",
);

const activeTab = $derived(page.url.searchParams.get("tab") || "overview");

function changeTab(tab: string) {
  const url = new URL(page.url);
  url.searchParams.set("tab", tab);
  goto(url.toString(), { replaceState: true });
}

const SortIconQuery = $derived(getSortIcon("query"));
const SortIconCount = $derived(getSortIcon("count"));
const SortIconTimestamp = $derived(getSortIcon("timestamp"));
</script>

<div class="container mx-auto max-w-7xl p-6">
  <header class="mb-8">
    <h1 class="mb-2 text-3xl font-bold tracking-tight">Search Analytics</h1>
    <p class="text-muted-foreground">
      Monitor and analyze search queries from your Meilisearch instance
    </p>
    <Badge class="mt-2" variant="outline">Production Only</Badge>
  </header>

  <div class="mb-8 flex flex-wrap gap-4">
    <div class="flex items-center">
      <Label for="timeRange" class="mr-2">Time range:</Label>
      <Select.Root
        type="single"
        name="timeRange"
        bind:value={selectTimeRangeValue}
      >
        <Select.Trigger class="w-[180px]">
          {selectTimeRangeTriggerContent}
        </Select.Trigger>
        <Select.Content>
          <Select.Group>
            <Select.GroupHeading>Time Range</Select.GroupHeading>
            {#each selectTimeRange as select (select.value)}
              <Select.Item value={select.value} label={select.label}>
                {select.label}
              </Select.Item>
            {/each}
          </Select.Group>
        </Select.Content>
      </Select.Root>
    </div>

    <div class="flex items-center">
      <Label for="deploymentLimit" class="mr-2">Max deployments:</Label>
      <Select.Root
        type="single"
        name="deploymentLimit"
        bind:value={selectDeploymentLimitValue}
      >
        <Select.Trigger class="w-[180px]">
          {selectDeploymentLimitTriggerContent}
        </Select.Trigger>
        <Select.Content>
          <Select.Group>
            <Select.GroupHeading>Deployment Limit</Select.GroupHeading>
            {#each selectDeploymentLimit as select (select.value)}
              <Select.Item value={select.value} label={select.label}>
                {select.label}
              </Select.Item>
            {/each}
          </Select.Group>
        </Select.Content>
      </Select.Root>
    </div>

    <Button onclick={fetchAnalytics}>Refresh</Button>
  </div>

  {#if isLoading}
    <div class="grid grid-cols-1 gap-4 md:grid-cols-3">
      <Card.Root>
        <Card.Header>
          <Skeleton class="h-4 w-[120px]" />
        </Card.Header>
        <Card.Content>
          <Skeleton class="h-10 w-[60px]" />
        </Card.Content>
      </Card.Root>

      <Card.Root>
        <Card.Header>
          <Skeleton class="h-4 w-[140px]" />
        </Card.Header>
        <Card.Content>
          <Skeleton class="h-10 w-[60px]" />
        </Card.Content>
      </Card.Root>

      <Card.Root>
        <Card.Header>
          <Skeleton class="h-4 w-[100px]" />
        </Card.Header>
        <Card.Content>
          <Skeleton class="h-10 w-[100px]" />
        </Card.Content>
      </Card.Root>
    </div>

    <Card.Root class="mt-6">
      <Card.Header>
        <Skeleton class="h-4 w-[200px]" />
      </Card.Header>
      <Card.Content>
        <div class="space-y-2">
          {#each Array(5) as _}
            <Skeleton class="h-10 w-full" />
          {/each}
        </div>
      </Card.Content>
    </Card.Root>
  {:else if error}
    <div class="bg-destructive/15 rounded-lg p-4">
      <p class="font-medium text-destructive">Error: {error}</p>
      <p class="mt-2 text-sm text-muted-foreground">
        Please try again or check the server logs.
      </p>
    </div>
  {:else if analyticsData}
    <div class="mb-8 grid grid-cols-1 gap-4 md:grid-cols-3">
      <Card.Root>
        <Card.Header class="pb-2">
          <Card.Title>Total Queries</Card.Title>
          <Card.Description>All search operations</Card.Description>
        </Card.Header>
        <Card.Content>
          <p class="text-5xl font-bold">{analyticsData.totalQueries}</p>
        </Card.Content>
      </Card.Root>

      <Card.Root>
        <Card.Header class="pb-2">
          <Card.Title>Unique Queries</Card.Title>
          <Card.Description>Distinct search terms</Card.Description>
        </Card.Header>
        <Card.Content>
          <p class="text-5xl font-bold">{analyticsData.uniqueQueries}</p>
        </Card.Content>
      </Card.Root>

      <Card.Root>
        <Card.Header class="pb-2">
          <Card.Title>Time Range</Card.Title>
          <Card.Description>Period analyzed</Card.Description>
        </Card.Header>
        <Card.Content>
          <div class="flex flex-col items-center gap-2 sm:flex-row">
            <div
              class="w-full flex-1 rounded-md border bg-muted/20 px-3 py-2 text-center text-sm font-medium sm:w-auto"
            >
              {formatTimeRange(selectTimeRangeValue)}
            </div>

            <X class="hidden h-4 w-4 text-muted-foreground sm:block" />

            <div
              class="mt-2 w-full flex-1 rounded-md border bg-muted/20 px-3 py-2 text-center text-sm font-medium sm:mt-0 sm:w-auto"
            >
              {formatDeploymentLimit(selectDeploymentLimitValue)}
            </div>
          </div>

          <div class="mt-3 space-y-1 text-xs">
            <div class="flex items-center justify-between border-b pb-1">
              <span class="font-medium">From:</span>
              <span>{formatDate(analyticsData.timeRange.from)}</span>
            </div>
            <div class="flex items-center justify-between">
              <span class="font-medium">To:</span>
              <span>{formatDate(analyticsData.timeRange.to)}</span>
            </div>
            <div class="pt-1 text-center italic text-muted-foreground">
              {getRelativeDateString(new Date(analyticsData.timeRange.from))} → now
            </div>
          </div>
        </Card.Content>
      </Card.Root>
    </div>

    <Tabs.Root value={activeTab} class="mb-8" onValueChange={changeTab}>
      <Tabs.List>
        <Tabs.Trigger value="overview">Overview</Tabs.Trigger>
        <Tabs.Trigger value="queries">All Queries</Tabs.Trigger>
        <Tabs.Trigger value="charts">Charts</Tabs.Trigger>
      </Tabs.List>

      <Tabs.Content value="overview">
        <Card.Root>
          <Card.Header>
            <Card.Title>Top Search Queries</Card.Title>
            <Card.Description
              >Most frequently used search terms</Card.Description
            >
          </Card.Header>
          <Card.Content>
            {#if analyticsData.queries.length === 0}
              <p class="py-4 text-center text-muted-foreground">
                No search queries found in the selected time range.
              </p>
            {:else}
              <Table.Root>
                <Table.Header>
                  <Table.Row>
                    <Table.Head class="w-12">Rank</Table.Head>
                    <Table.Head>Query</Table.Head>
                    <Table.Head>Index</Table.Head>
                    <Table.Head class="w-24 text-right">Count</Table.Head>
                    <Table.Head class="w-48">Last Searched</Table.Head>
                  </Table.Row>
                </Table.Header>
                <Table.Body>
                  {#each analyticsData.queries.slice(0, 10) as stat, i}
                    <Table.Row>
                      <Table.Cell class="font-medium">{i + 1}</Table.Cell>
                      <Table.Cell>
                        {#if stat.query}
                          {stat.query}
                        {:else}
                          <span class="italic text-muted-foreground"
                            >(empty query)</span
                          >
                        {/if}
                      </Table.Cell>
                      <Table.Cell>
                        {stat.indexUid || "-"}
                      </Table.Cell>
                      <Table.Cell class="text-right">{stat.count}</Table.Cell>
                      <Table.Cell>
                        {#if stat.timestamps.length > 0}
                          {getTimeDifference(
                            stat.timestamps[stat.timestamps.length - 1]
                          )}
                        {/if}
                      </Table.Cell>
                    </Table.Row>
                  {/each}
                </Table.Body>
              </Table.Root>
            {/if}
          </Card.Content>
        </Card.Root>
      </Tabs.Content>

      <Tabs.Content value="queries">
        <Card.Root>
          <Card.Header>
            <Card.Title>All Search Queries</Card.Title>
            <Card.Description>Complete list of search terms</Card.Description>
            <div class="pt-2">
              <Input
                type="search"
                placeholder="Filter queries..."
                bind:value={searchInput}
              />
            </div>
          </Card.Header>
          <Card.Content>
            {#if filteredQueries.length === 0}
              <p class="py-4 text-center text-muted-foreground">
                {searchInput
                  ? "No matching queries found."
                  : "No search queries found in the selected time range."}
              </p>
            {:else}
              <div class="rounded-md border">
                <Table.Root>
                  <Table.Header>
                    <Table.Row>
                      <Table.Head
                        class="cursor-pointer select-none"
                        onclick={() => toggleSort("query")}
                      >
                        <div class="flex items-center gap-1">
                          Query
                          <SortIconQuery class="h-4 w-4" />
                        </div>
                      </Table.Head>
                      <Table.Head>Index</Table.Head>
                      <Table.Head
                        class="w-24 cursor-pointer select-none text-right"
                        onclick={() => toggleSort("count")}
                      >
                        <div class="flex items-center justify-end gap-1">
                          Count
                          <SortIconCount class="h-4 w-4" />
                        </div>
                      </Table.Head>
                      <Table.Head
                        class="w-48 cursor-pointer select-none"
                        onclick={() => toggleSort("timestamp")}
                      >
                        <div class="flex items-center gap-1">
                          Last Searched
                          <SortIconTimestamp class="h-4 w-4" />
                        </div>
                      </Table.Head>
                    </Table.Row>
                  </Table.Header>
                  <Table.Body>
                    {#each filteredQueries as stat}
                      <Table.Row>
                        <Table.Cell>
                          {#if stat.query}
                            {stat.query}
                          {:else}
                            <span class="italic text-muted-foreground"
                              >(empty query)</span
                            >
                          {/if}
                        </Table.Cell>
                        <Table.Cell>
                          {stat.indexUid || "-"}
                        </Table.Cell>
                        <Table.Cell class="text-right">{stat.count}</Table.Cell>
                        <Table.Cell>
                          {#if stat.timestamps.length > 0}
                            {getTimeDifference(
                              stat.timestamps[stat.timestamps.length - 1]
                            )}
                          {/if}
                        </Table.Cell>
                      </Table.Row>
                    {/each}
                  </Table.Body>
                </Table.Root>
              </div>
            {/if}
          </Card.Content>
        </Card.Root>
      </Tabs.Content>

      <Tabs.Content value="charts">
        <div class="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <!-- Top 5 Queries Bar Chart -->
          <Card.Root>
            <Card.Header>
              <Card.Title>Top 5 Queries</Card.Title>
              <Card.Description
                >Distribution of most frequent searches</Card.Description
              >
            </Card.Header>
            <Card.Content>
              {#if barChartData.length === 0}
                <p class="py-12 text-center text-muted-foreground">
                  No data available
                </p>
              {:else}
                <Chart.Container config={chartConfig} >
                  <BarChart
                    data={barChartData}
                    x="name"
                    axis="x"
                    y="value"
                    xScale={scaleBand().padding(0.4)}
                    yDomain={[0, null]}
                    series={[
                      {
                        key: "value",
                        color: chartConfig.top5.color,
                        label: chartConfig.top5.label,
                      },
                    ]}
                  >
                    {#snippet tooltip()}
                      <Chart.Tooltip />
                    {/snippet}
                  </BarChart>
                </Chart.Container>
              {/if}
            </Card.Content>
          </Card.Root>

          <!-- Time Series Chart -->
          <Card.Root>
            <Card.Header>
              <Card.Title>Queries Over Time</Card.Title>
              <Card.Description>Search activity trend</Card.Description>
            </Card.Header>
            <Card.Content>
              {#if formattedLineChartData.length <= 1}
                <p class="py-12 text-center text-muted-foreground">
                  Not enough data available
                </p>
              {:else}
                <Chart.Container config={chartConfig} >
                  <AreaChart
                    data={formattedLineChartData}
                    x="date"
                    xScale={scaleTime()}
                    y="searches"
                    yDomain={[0, null]}
                    seriesLayout="stack"
                    series={[
                      {
                        key: "searches",
                        label: "queries",
                        color: chartConfig.qot.color,
                      },
                    ]}
                    props={{
                      area: {
                        curve: curveLinear,
                        "fill-opacity": 0.4,
                        line: { class: "stroke-1" },
                        motion: "tween",
                      },
                    }}
                    yNice
                  >
                    {#snippet tooltip()}
                      <Chart.Tooltip />
                    {/snippet}
                  </AreaChart>
                </Chart.Container>
              {/if}
            </Card.Content>
          </Card.Root>
        </div>
      </Tabs.Content>
    </Tabs.Root>
  {:else}
    <p class="py-12 text-center text-muted-foreground">No data available</p>
  {/if}
</div>

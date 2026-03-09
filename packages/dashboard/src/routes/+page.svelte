<script lang="ts">
import { getHealth, getStats, getTasks } from "$lib/services/meilisearch";
import { indexes } from "$lib/stores/indexes";
import type {
  MeiliSearchHealth,
  MeiliSearchStats,
  MeiliSearchTask,
} from "$lib/types";

import { Badge } from "$lib/components/ui/badge";
import { Button } from "$lib/components/ui/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "$lib/components/ui/card";
import { Skeleton } from "$lib/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "$lib/components/ui/table";
import { meilisearchReady } from "$lib/stores/meilisearch-ready";

let stats: MeiliSearchStats | null = null;
let health: MeiliSearchHealth | null = null;
let tasks: MeiliSearchTask[] = [];
let isLoading = true;
let error = null;
const tasksPagination = {
  offset: 0,
  limit: 10,
};

$: if ($meilisearchReady) {
  loadDashboardData();
}

async function loadDashboardData() {
  isLoading = true;
  error = null;

  try {
    const [statsResult, healthResult, tasksResult] = await Promise.all([
      getStats(),
      getHealth(),
      getTasks({ limit: tasksPagination.limit }),
    ]);
    stats = statsResult;
    health = healthResult;
    tasks = tasksResult.results || [];
  } catch (err) {
    error = err;
    console.error("Failed to load dashboard data:", err);
  } finally {
    isLoading = false;
  }
}

function formatBytes(bytes: number, decimals = 2): string {
  if (bytes === 0) return "0 Bytes";

  const k = 1024;
  const dm = decimals < 0 ? 0 : decimals;
  const sizes = ["Bytes", "KB", "MB", "GB", "TB", "PB", "EB", "ZB", "YB"];

  const i = Math.floor(Math.log(bytes) / Math.log(k));

  return `${Number.parseFloat((bytes / k ** i).toFixed(dm))} ${sizes[i]}`;
}

function getStatusColor(
  status: string,
): "default" | "destructive" | "secondary" | "outline" {
  switch (status.toLowerCase()) {
    case "succeeded":
      return "default";
    case "failed":
      return "destructive";
    case "processing":
      return "outline";
    case "enqueued":
      return "secondary";
    default:
      return "default";
  }
}

async function loadMoreTasks(): Promise<void> {
  tasksPagination.offset += tasksPagination.limit;
  try {
    const moreTasks = await getTasks({
      offset: tasksPagination.offset,
      limit: tasksPagination.limit,
    });

    if (moreTasks?.results) {
      tasks = [...tasks, ...moreTasks.results];
    }
  } catch (error) {
    console.error("Failed to load more tasks:", error);
  }
}
</script>

<svelte:head>
  <title>DASHBOARD</title>
  <meta name="description" content="CATALOG SEARCH DASHBOARD" />
</svelte:head>
  
  <div class="mx-auto max-w-6xl space-y-6">
    <h1 class="text-3xl font-bold tracking-tight">Dashboard</h1>
    
    {#if isLoading}
      <div class="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
        {#each Array(4) as _}
          <Card>
            <CardHeader>
              <Skeleton class="h-4 w-24" />
            </CardHeader>
            <CardContent>
              <Skeleton class="h-8 w-20" />
            </CardContent>
          </Card>
        {/each}
      </div>
      
      <Skeleton class="h-64 w-full" />
    {:else}
      <div class="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-5">
        <Card>
          <CardHeader>
            <CardTitle class="text-sm font-medium">Indexes</CardTitle>
          </CardHeader>
          <CardContent>
            <div class="font-mono text-2xl font-bold">{$indexes.length}</div>
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader>
            <CardTitle class="text-sm font-medium">Documents</CardTitle>
          </CardHeader>
          <CardContent>
            <div class="font-mono text-2xl font-bold">
              {stats ? stats.databaseSize.numberOfDocuments : '0'}
            </div>
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader>
            <CardTitle class="text-sm font-medium">Database Size</CardTitle>
          </CardHeader>
          <CardContent>
            <div class="font-mono text-2xl font-bold">
              {stats ? formatBytes(stats.databaseSize.sizeInBytes) : '0 Bytes'}
            </div>
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader>
            <CardTitle class="text-sm font-medium">MeiliSearch Version</CardTitle>
          </CardHeader>
          <CardContent>
            <div class="font-mono text-2xl font-bold">{health ? health.version : '-'}</div>
          </CardContent>
        </Card>

        <Card>
            <CardHeader>
                <CardTitle class="text-sm font-medium">Status</CardTitle>
            </CardHeader>
            <CardContent>
                <div class="font-mono text-2xl font-bold">
                    {health ? health.status : '-'}
                </div>
            </CardContent>
        </Card>
      </div>
      
      <Card>
        <CardHeader>
          <CardTitle>Recent Tasks</CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Task ID</TableHead>
                <TableHead>Type</TableHead>
                <TableHead>Index</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Started</TableHead>
                <TableHead>Duration</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {#if tasks.length > 0}
                {#each tasks as task (task.uid)}
                  <TableRow>
                    <TableCell>{task.uid}</TableCell>
                    <TableCell>{task.type}</TableCell>
                    <TableCell>
                      <Button href={`/indexes/${task.indexUid}`} variant="link" class="p-0 text-sm" >
                      {task.indexUid || '-'}
                      </Button>
                    </TableCell>
                    <TableCell>
                      <Badge variant={getStatusColor(task.status)}>
                        {task.status}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      {new Date(task.startedAt).toLocaleString()}
                    </TableCell>
                    <TableCell>
                      {task.finishedAt 
                        ? Math.round((new Date(task.finishedAt).getTime() - new Date(task.startedAt).getTime()) / 1000) + 's'
                        : 'In progress'}
                    </TableCell>
                  </TableRow>
                {/each}
              {:else}
                <TableRow>
                  <TableCell colspan={6} class="py-6 text-center">No tasks found</TableCell>
                </TableRow>
              {/if}
            </TableBody>
          </Table>
          
          {#if tasks.length > 0}
            <div class="mt-4 flex justify-center">
              <Button variant="outline" onclick={loadMoreTasks}>
                Load More Tasks
              </Button>
            </div>
          {/if}
        </CardContent>
      </Card>
    {/if}
  </div>
<script lang="ts">
import { page } from "$app/state";

import { enhance } from "$app/forms";
import { Badge } from "$lib/components/ui/badge";
import { Button } from "$lib/components/ui/button";
import { Label } from "$lib/components/ui/label";
</script>

<footer class="flex h-[48px] items-center justify-between gap-5 border-t p-4 text-center text-xs text-muted-foreground">
    <p>© {new Date().getFullYear()} catalog records inc.</p>

    {#if page.data.session}

    <form
      method="POST"
      action="/logout"
      use:enhance
      >


    <Button type="submit" class="max-h-[32px] text-xs text-muted-foreground hover:text-foreground" variant="outline">
      Logout
    </Button>
    </form>
    {/if}
  
</footer>
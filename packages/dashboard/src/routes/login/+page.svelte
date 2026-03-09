<!-- src/routes/signin/+page.svelte -->
<script lang="ts">
import { enhance } from "$app/forms";
import { goto } from "$app/navigation";
import { Button } from "$lib/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "$lib/components/ui/card";
import { Input } from "$lib/components/ui/input";
import { Label } from "$lib/components/ui/label";

import Tunnel from "$lib/components/Tunnel.svelte";
import { playAudio } from "$lib/services/audio";
import { Lock } from "@lucide/svelte/icons";

import type { ActionResult } from "@sveltejs/kit";

import { isVercelPRPreview } from "$lib/utils/vercel";

let isSubmitting = $state(false);
let password = $state("");
let credentialsError = $state(false);

function handleLoginResult(result: ActionResult) {
  isSubmitting = false;

  if (result.type === "redirect") {
    sessionStorage.setItem("justLoggedIn", "true");
    playAudio("login");
  } else if (result.type === "failure") {
    credentialsError = true;
  }
}

function handleOAuthLogin() {
  isSubmitting = true;
  credentialsError = false;
  goto("/auth/login/google");
  sessionStorage.setItem("justLoggedIn", "true");
}
</script>

<Tunnel ringCount={10} usePrimaryColor={true} />
<div class="flex h-full items-center justify-center p-4">
  <Card class="w-full max-w-md bg-background/50">
    <CardHeader>
      <CardTitle>Authentication</CardTitle>
      <CardDescription>
        Please authenticate to access the dashboard
      </CardDescription>
    </CardHeader>
    <CardContent class="space-y-4">
      <Button
        type="submit"
        variant="outline"
        class="w-full"
        disabled={isSubmitting}
        onclick={handleOAuthLogin}
      >
        Sign in with Google
      </Button>

      {#if isVercelPRPreview}
        <!-- Divider -->
        <div class="relative">
          <div class="absolute inset-0 flex items-center">
            <span class="w-full border-t"></span>
          </div>
          <div class="relative flex justify-center text-xs uppercase">
            <span class="bg-background px-2 text-muted-foreground">Or</span>
          </div>
        </div>

        <!-- Credentials Form -->
        <form
          method="POST"
          action="/auth/login/credentials"
          use:enhance={({ formData, action, cancel }) => {
            isSubmitting = true;
            credentialsError = false;
            return async ({ result, update }) => {
              console.log("result", result);
              update();
              handleLoginResult(result);
            };
          }}
        >
          <input type="hidden" name="providerId" value="credentials" />

          <div class="space-y-4">
            <div>
              <Label for="password" class="flex items-center pb-2">
                <Lock class="mr-2 h-4 w-4" />
                Password
              </Label>
              <Input
                id="password"
                name="password"
                type="password"
                bind:value={password}
                placeholder="Enter password"
                required
              />
            </div>

            {#if credentialsError}
              <p
                class="animate-pulse font-mono text-sm text-destructive fade-in-30"
              >
                INCORRECT CREDENTIALS!
              </p>
            {/if}

            <Button type="submit" class="w-full" disabled={isSubmitting}>
              {isSubmitting ? "Logging in..." : "Login"}
            </Button>
          </div>
        </form>
      {/if}
    </CardContent>
  </Card>
</div>

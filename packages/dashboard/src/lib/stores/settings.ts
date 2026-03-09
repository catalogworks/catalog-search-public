import { browser } from "$app/environment";
import type { MeiliSearchSettings } from "$lib/types";
import type { MeiliSearch } from "meilisearch";
import { writable } from "svelte/store";

import { PUBLIC_MEILISEARCH_HOST } from "$lib/utils/env";

import { mode } from "mode-watcher";

const defaultSettings: MeiliSearchSettings = {
  host: PUBLIC_MEILISEARCH_HOST,
  apiKey: "",
  theme: "dark",
};

const initialSettings: MeiliSearchSettings = browser
  ? JSON.parse(
      localStorage.getItem("meilisearch-settings") ||
        JSON.stringify(defaultSettings),
    )
  : defaultSettings;

export const settings = writable<MeiliSearchSettings>(initialSettings);

if (browser) {
  settings.subscribe((value) => {
    localStorage.setItem("meilisearchSettings", JSON.stringify(value));
  });

  mode.subscribe((value) => {
    settings.update((settings) => ({
      ...settings,
      theme: value ? "dark" : "light",
    }));
  });
}

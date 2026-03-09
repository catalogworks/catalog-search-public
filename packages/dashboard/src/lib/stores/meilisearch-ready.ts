import { writable } from "svelte/store";

export const meilisearchReady = writable<boolean>(false);

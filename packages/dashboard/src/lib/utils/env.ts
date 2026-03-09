import { browser } from "$app/environment";

export const PUBLIC_MEILISEARCH_HOST = browser
  ? import.meta.env.PUBLIC_MEILISEARCH_HOST ||
    "https://catalog-search.up.railway.app"
  : process.env.PUBLIC_MEILISEARCH_HOST ||
    "https://catalog-search.up.railway.app";

export const getServerEnv = () => {
  if (browser) {
    throw new Error("This function should only be called on the server");
  }

  return {
    MEILISEARCH_API_KEY: process.env.MEILISEARCH_API_KEY,
  };
};

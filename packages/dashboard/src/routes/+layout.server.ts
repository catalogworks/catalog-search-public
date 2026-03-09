import { MEILISEARCH_API_KEY } from "$env/static/private";
import { PUBLIC_MEILISEARCH_HOST } from "$env/static/public";

export const load = async (events) => {
  const session = events.locals.session;

  return {
    meiliSearch: {
      host: PUBLIC_MEILISEARCH_HOST,
      apiKey: MEILISEARCH_API_KEY,
    },
    session,
  };
};

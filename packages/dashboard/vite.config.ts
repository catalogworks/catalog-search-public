import { sveltekit } from "@sveltejs/kit/vite";
import tailwindcss from "@tailwindcss/vite";
import { defineConfig } from "vite";

export default defineConfig({
  plugins: [tailwindcss(), sveltekit()],
  define: {
    "process.env.PUBLIC_MEILISEARCH_HOST": JSON.stringify(
      process.env.PUBLIC_MEILISEARCH_HOST,
    ),
  },
});

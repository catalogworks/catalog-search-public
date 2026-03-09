import adapterVercel from "@sveltejs/adapter-vercel";
import { vitePreprocess } from "@sveltejs/vite-plugin-svelte";
import adapterBun from "svelte-adapter-bun";

/** @type {import('@sveltejs/kit').Config} */
const config = {
  preprocess: vitePreprocess(),
  kit: {
    adapter: process.env.VERCEL
      ? adapterVercel({
          maxDuration: 60,
          runtime: "experimental_bun1.x",
        })
      : adapterBun(),
    csrf: {
      checkOrigin: true,
    },
  },
};

export default config;

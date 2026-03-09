import dts from "./lib/dtsplugin";

console.log("Building search-utils...");

await Bun.$`rm -rf dist`;

await Bun.build({
  entrypoints: [
    "./src/filter/filter.ts",
    "./src/filter/types.ts",
    "./src/hits/types.ts",
  ],
  outdir: "./dist",
  root: ".",
  minify: false,
  plugins: [
    dts({
      compilationOptions: {
        preferredConfigPath: "./tsconfig.dts.json",
      },
    }),
  ],
  splitting: true,
  format: "esm",
  packages: "bundle",
  target: "node",
  sourcemap: "inline",
});

import fs from "node:fs";
import path from "node:path";
import {
  type CompilationOptions,
  type EntryPointConfig,
  generateDtsBundle,
} from "dts-bundle-generator";

const getTSConfigPath = (): { path: string } | undefined => {
  const tsconfigPath = path.resolve(process.cwd(), "tsconfig.json");
  return fs.existsSync(tsconfigPath) ? { path: tsconfigPath } : undefined;
};

type Options = Omit<EntryPointConfig, "filePath"> & {
  compilationOptions?: CompilationOptions;
};

const dts = (options?: Options): import("bun").BunPlugin => {
  return {
    name: "bun-plugin-dts",
    async setup(build) {
      const { compilationOptions, ...rest } = options || {};

      const entrypoints = [...build.config.entrypoints].sort();
      const entries = entrypoints.map((entry) => {
        return {
          filePath: entry,
          ...rest,
        };
      });

      const tsconfig =
        compilationOptions?.preferredConfigPath ?? getTSConfigPath()?.path;
      const result = generateDtsBundle(entries, {
        ...compilationOptions,
        preferredConfigPath: tsconfig,
        followSymlinks: true,
      });

      const outDir = build.config.outdir || "./dist";
      if (!fs.existsSync(outDir)) {
        fs.mkdirSync(outDir);
      }

      await Promise.all(
        entrypoints.map((entry, index) => {
          const dtsFile = entry
            .replace(/^.*\//, "")
            .replace(/\.[jtm]s$/, ".d.ts");
          const outFile = path.join(outDir, dtsFile);
          return Bun.write(outFile, result[index]);
        }),
      );
    },
  };
};

export default dts;

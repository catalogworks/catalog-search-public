import path from "node:path";

const packagePath = path.resolve(import.meta.dir, "../../package.json");
const packageJSONFile = Bun.file(packagePath);
const packageJson = await packageJSONFile.json();
export const version = packageJson.version;

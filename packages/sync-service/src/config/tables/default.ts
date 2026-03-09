import type { TableConfig } from "../../types/config";

export const defaultRankingRules: TableConfig["rankingRules"] = [
  "words",
  "typo",
  "proximity",
  "attribute",
  "sort",
  "exactness",
];

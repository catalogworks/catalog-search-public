import type { TableConfig } from "../../types/config";
import { releasesTableConfig } from "./releases";
import { tagsTableConfig } from "./tags";
import { tracksTableConfig } from "./tracks";
import { usersTableConfig } from "./users";

export const tableConfigs: TableConfig[] = [
  usersTableConfig,
  tracksTableConfig,
  releasesTableConfig,
  tagsTableConfig,
];

import type { TableConfig } from "../../types/config";
import { defaultRankingRules } from "./default";

const filterableAttributes = [
  "id",
  "name",
  "releases",
  "tracks",
  "tracks.chain_id",
  "releases.chain_id",
  "releases_total_count_dev",
  "releases_total_count_public_dev",
  "releases_total_count_private_dev",
  "releases_total_count_prod",
  "releases_total_count_public_prod",
  "releases_total_count_private_prod",
  "tracks_total_count_dev",
  "tracks_total_count_public_dev",
  "tracks_total_count_private_dev",
  "tracks_total_count_prod",
  "tracks_total_count_public_prod",
  "tracks_total_count_private_prod",
] as const;

export const tagsTableConfig: TableConfig = {
  tableName: "tags",
  indexName: "tags",
  primaryKey: "id",
  databaseFields: ["id", "name"],
  fieldsToIndex: [
    "id",
    "name",
    "releases",
    "tracks",
    "releases.chain_id",
    "tracks.chain_id",
    "releases_total_count_dev",
    "releases_total_count_public_dev",
    "releases_total_count_private_dev",
    "releases_total_count_prod",
    "releases_total_count_public_prod",
    "releases_total_count_private_prod",
    "tracks_total_count_dev",
    "tracks_total_count_public_dev",
    "tracks_total_count_private_dev",
    "tracks_total_count_prod",
    "tracks_total_count_public_prod",
    "tracks_total_count_private_prod",
  ],
  searchableAttributes: ["name"],
  rankingRules: defaultRankingRules,
  filterableAttributes,
  sortableAttributes: [],
  relationalFields: [
    {
      fieldName: "tracks",
      foreignTable: "tracks",
      foreignKey: "track_id", // Field in junction table that references tracks.id
      foreignPrimaryKey: "id",
      fields: ["id", "title", "artist_id", "short_url", "chain_id", "private"],
      isArray: true,
      junctionTable: "tracks_tags",
    },
    {
      fieldName: "releases",
      foreignTable: "releases",
      foreignKey: "release_id", // Field in junction table that references releases.id
      foreignPrimaryKey: "id",
      fields: [
        "id",
        "title",
        "creator_id",
        "short_url",
        "chain_id",
        "type",
        "is_hidden_by_catalog",
        "is_hidden_by_artist",
        "release_date",
      ],
      isArray: true,
      junctionTable: "release_tags",
    },
  ],
};

export const tagsTableConfigFilterableAttributes = filterableAttributes;

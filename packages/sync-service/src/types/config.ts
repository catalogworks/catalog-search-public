export interface MeilisearchConfig {
  host: string;
  apiKey: string;
}

export interface RelationalField {
  /** name in search document */
  fieldName: string;
  /** related table in database */
  foreignTable: string;
  /** column linking to related table in db */
  foreignKey: string;
  /** primary key of related table */
  foreignPrimaryKey: string;
  /** fields to include from related table */
  fields: string[];
  /** whether the field is an array */
  isArray?: boolean;
  /** table to use as junction for many-to-many relationships */
  junctionTable?: string;
}

export interface TableConfig {
  /** name of the database table */
  tableName: string;
  /** name of the search index */
  indexName: string;
  /** primary key of the table */
  primaryKey: string;
  /** fields that exist in the databse table - used for SQL queries */
  databaseFields: string[];
  /** fields that exist in the search index - used for Meilisearch queries, can include relational fields */
  fieldsToIndex: string[];
  /** ranking rules */
  rankingRules?: string[];
  /** searchable attributes (use "*" for all) */
  searchableAttributes?: string[];
  /** filterable attributes */
  filterableAttributes: readonly string[];
  /** sortable attributes */
  sortableAttributes?: string[];
  /** relational fields - flattened onto document */
  relationalFields?: RelationalField[];
}

export interface SyncConfig {
  tables: TableConfig[];
  pollInterval?: number; // in milliseconds
}

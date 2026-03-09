import {
  releasesTableConfig,
  releasesTableConfigFilterableAttributes,
} from "@catalogworks/search-sync-service/src/config/tables/releases";
import {
  tagsTableConfig,
  tagsTableConfigFilterableAttributes,
} from "@catalogworks/search-sync-service/src/config/tables/tags";
import {
  tracksTableConfig,
  tracksTableConfigFilterableAttributes,
} from "@catalogworks/search-sync-service/src/config/tables/tracks";
import {
  usersTableConfig,
  usersTableConfigFilterableAttributes,
} from "@catalogworks/search-sync-service/src/config/tables/users";
import type { TableConfig } from "@catalogworks/search-sync-service/src/types/config";

// ==========================================================================
// Table config types
// Used to define the filterable attributes for a table with full type safety
// ==========================================================================
export interface TableConfigGenericFilterAttributes<
  T extends readonly string[] = readonly string[],
> extends TableConfig {
  filterableAttributes: T;
}

export const releasesTableConfigForFilter: TableConfigGenericFilterAttributes<
  typeof releasesTableConfigFilterableAttributes
> = {
  ...releasesTableConfig,
  filterableAttributes: releasesTableConfigFilterableAttributes,
};

export const tagsTableConfigForFilter: TableConfigGenericFilterAttributes<
  typeof tagsTableConfigFilterableAttributes
> = {
  ...tagsTableConfig,
  filterableAttributes: tagsTableConfigFilterableAttributes,
};

export const tracksTableConfigForFilter: TableConfigGenericFilterAttributes<
  typeof tracksTableConfigFilterableAttributes
> = {
  ...tracksTableConfig,
  filterableAttributes: tracksTableConfigFilterableAttributes,
};

export const usersTableConfigForFilter: TableConfigGenericFilterAttributes<
  typeof usersTableConfigFilterableAttributes
> = {
  ...usersTableConfig,
  filterableAttributes: usersTableConfigFilterableAttributes,
};

export type ReleaseTableConfigType = typeof releasesTableConfigForFilter;
export type TagsTableConfigType = typeof tagsTableConfigForFilter;
export type TracksTableConfigType = typeof tracksTableConfigForFilter;
export type UsersTableConfigType = typeof usersTableConfigForFilter;

// ==========================================================================
// Filter builder types
// ==========================================================================

// Table registry
export const tables = {
  releases: releasesTableConfigForFilter,
  tracks: tracksTableConfigForFilter,
  users: usersTableConfigForFilter,
  tags: tagsTableConfigForFilter,
} as const;

// Table names
export type TableName = keyof typeof tables;

// Filterable attributes for a table
export type FilterableAttrs<T extends TableName> =
  (typeof tables)[T]["filterableAttributes"][number];

// Supported filter values
export type FilterValue =
  | string
  | number
  | boolean
  | null
  | Array<string | number | boolean>;

// ====================================================================
// Core filter builder types
// ====================================================================
export type Expression =
  | { type: "condition"; text: string }
  | { type: "group"; operator: "AND" | "OR"; expressions: Expression[] };

// Top-level expressions with operator information
export type TopLevelExpression = {
  expression: Expression;
  operator: "AND" | "OR";
};

// Initial filter builder state
export interface FilterBuilder {
  for: <T extends TableName>(table: T) => FieldSelector<T>;
}

// Field selector state - select a field to filter on
export interface FieldSelector<T extends TableName> {
  where: <F extends FilterableAttrs<T>>(field: F) => FieldOperator<T, F>;
  and: (
    builder: (filter: FieldSelector<T>) => FieldSelector<T>,
  ) => FieldSelector<T>;
  or: (
    builder: (filter: FieldSelector<T>) => FieldSelector<T>,
  ) => FieldSelector<T>;
  build: () => string;

  // Internal method for getting expressions - used by other builds
  _getExpressions: () => TopLevelExpression[];
}

// Field operator state - apply an operator to a field
export interface FieldOperator<
  T extends TableName,
  F extends FilterableAttrs<T>,
> {
  // Comparison operators
  equals: (value: FilterValue) => FieldSelector<T>;
  notEquals: (value: FilterValue) => FieldSelector<T>;
  greaterThan: (value: number | string) => FieldSelector<T>;
  greaterThanOrEqual: (value: number | string) => FieldSelector<T>;
  lessThan: (value: number | string) => FieldSelector<T>;
  lessThanOrEqual: (value: number | string) => FieldSelector<T>;

  // Range operator
  between: (start: number | string, end: number | string) => FieldSelector<T>;

  // Existence operators
  exists: () => FieldSelector<T>;
  notExists: () => FieldSelector<T>;
  isEmpty: () => FieldSelector<T>;
  isNotEmpty: () => FieldSelector<T>;
  isNull: () => FieldSelector<T>;
  isNotNull: () => FieldSelector<T>;

  // Array operators
  in: (values: Array<string | number | boolean>) => FieldSelector<T>;
  notIn: (values: Array<string | number | boolean>) => FieldSelector<T>;

  // Text operators
  contains: (value: string) => FieldSelector<T>;
  notContains: (value: string) => FieldSelector<T>;
  startsWith: (value: string) => FieldSelector<T>;
  notStartsWith: (value: string) => FieldSelector<T>;
}

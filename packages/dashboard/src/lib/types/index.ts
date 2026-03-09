export interface MeiliSearchSettings {
  host: string;
  apiKey: string;
  theme: "light" | "dark";
}

export interface MeiliSearchIndex {
  uid: string;
  primaryKey: string | undefined;
  createdAt: string | Date | undefined;
  updatedAt: string | Date | undefined;
  stats?: {
    numberOfDocuments: number;
    isIndexing: boolean;
  };
}

export interface MeiliSearchKey {
  key: string;
  name?: string;
  description?: string;
  uid?: string;
  actions: string[];
  indexes: string[];
  expiresAt: string | null | Date | undefined;
  createdAt: string | Date;
  updatedAt: string | Date;
}

export interface MeiliSearchTask {
  uid: number;
  indexUid?: string;
  status: "enqueued" | "processing" | "succeeded" | "failed" | "canceled";
  type: string;
  canceledBy?: number;
  // biome-ignore lint/suspicious/noExplicitAny: <explanation>
  details: Record<string, any>;
  error?: {
    message?: string;
    code?: string;
    type?: string;
    link?: string;
  };
  duration?: number | string;
  startedAt: string | Date;
  finishedAt?: string | Date;
  enqueuedAt: string | Date;
}

export interface MeiliSearchStats {
  databaseSize: {
    sizeInBytes: number;
    numberOfDocuments: number;
  };
  lastUpdate?: string;
  indexes: Record<
    string,
    {
      numberOfDocuments: number;
      isIndexing: boolean;
    }
  >;
}

export interface MeiliSearchHealth {
  status: string;
  version: string;
}

export interface NewIndexParams {
  uid: string;
  primaryKey?: string;
}

export interface NewKeyParams {
  description?: string;
  name?: string;
  actions: string[];
  indexes: string[];
  expiresAt?: string | null;
}

export interface SearchParams {
  q?: string;
  offset?: number;
  limit?: number;
  filter?: string | string[];
  facets?: string[];
  sort?: string[];
  attributesToRetrieve?: string[];
  attributesToCrop?: string[];
  cropLength?: number;
  attributesToHighlight?: string[];
  showMatchesPosition?: boolean;
}

export interface PaginationParams {
  offset?: number;
  limit?: number;
}

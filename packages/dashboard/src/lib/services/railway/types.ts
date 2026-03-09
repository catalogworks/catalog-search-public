export interface Deployment {
  id: string;
  status: DeploymentStatus;
  createdAt: string;
}

export enum DeploymentStatus {
  INITIALIZING = "INITIALIZING",
  BUILDING = "BUILDING",
  DEPLOYING = "DEPLOYING",
  ACTIVE = "ACTIVE",
  CRASHED = "CRASHED",
  FAILED = "FAILED",
  REMOVING = "REMOVING",
  REMOVED = "REMOVED",
  COMPLETED = "COMPLETED",
}

export interface DeploymentsResponse {
  deployments: {
    edges: {
      node: Deployment;
    }[];
  };
}

export interface DeploymentLog {
  message: string;
  severity: LogSeverity;
  timestamp: string;
}

export enum LogSeverity {
  DEBUG = "DEBUG",
  INFO = "INFO",
  WARN = "WARN",
  ERROR = "ERROR",
}

export interface DeploymentLogsResponse {
  deploymentLogs: DeploymentLog[];
}

export interface SearchQuery {
  timestamp: string;
  query: string;
  filters?: string | null;
  indexUid: string;
}

export interface SearchQueryStat {
  query: string;
  count: number;
  timestamps: string[];
}

export interface GraphQLError {
  message: string;
  locations?: { line: number; column: number }[];
  path?: string[];
  extensions?: Record<string, unknown>;
}

export interface GraphQLResponse<T> {
  data?: T;
  errors?: GraphQLError[];
}

// Configuration type module: defines the four sections — services, feature flags, resource limits and logging — and the shared types for the override patch.
export interface ServerConfig {
  host: string;
  port: number;
  timeoutMs: number;
}

export interface FeatureConfig {
  cache: boolean;
  metrics: boolean;
  beta: boolean;
}

export interface LimitConfig {
  maxItems: number;
  maxBytes: number;
  retry: number;
}

export interface LogConfig {
  level: string;
  json: boolean;
}

export interface AppConfig {
  server: ServerConfig;
  features: FeatureConfig;
  limits: LimitConfig;
  log: LogConfig;
}

export interface ConfigPatch {
  server?: Partial<ServerConfig>;
  features?: Partial<FeatureConfig>;
  limits?: Partial<LimitConfig>;
  log?: Partial<LogConfig>;
}

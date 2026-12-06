export interface ApiSuccessResponse<T> {
  success: true;
  data: T;
  meta?: {
    requestId?: string;
    timestamp: string;
  };
}

export interface ApiErrorResponse {
  success: false;
  error: {
    code: string;
    message: string;
    details?: Record<string, string[]>;
  };
  meta?: {
    requestId?: string;
    timestamp: string;
  };
}

export type ServiceStatus = 'up' | 'degraded' | 'down' | 'planned';

export interface ServiceHealthItem {
  name: string;
  status: ServiceStatus;
  storageDriver?: string;
  latencyMs?: number;
  url?: string;
  description?: string;
  metrics?: Record<string, number>;
}

export interface GatewayHealthResponse {
  gateway: ServiceHealthItem;
  services: ServiceHealthItem[];
  timestamp: string;
}

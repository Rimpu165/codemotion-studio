export interface ApiErrorPayload {
  code: string;
  message: string;
  details?: unknown;
  requestId?: string;
}

export interface ApiSuccessResponse<T> {
  success: true;
  data: T;
  requestId?: string;
}

export interface ApiErrorResponse {
  success: false;
  error: ApiErrorPayload;
}

export type ApiResponse<T> = ApiSuccessResponse<T> | ApiErrorResponse;

export type DatabaseState = "connected" | "connecting" | "disconnected" | "disconnecting";

export interface HealthCheckData {
  service: string;
  status: "ok" | "degraded";
  environment: string;
  version: string;
  uptimeSeconds: number;
  timestamp: string;
  database: {
    state: DatabaseState;
    connected: boolean;
  };
}

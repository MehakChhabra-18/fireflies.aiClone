/** Response shapes returned by the FastAPI backend (Phase 1). */

export interface HealthResponse {
  status: string;
  service: string;
  version: string;
  environment: string;
  timestamp: string;
}

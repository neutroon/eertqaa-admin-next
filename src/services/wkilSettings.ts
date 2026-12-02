import { apiService } from "./api";
import { API_CONFIG, ApiError } from "@/config/api";

export type WkilValidationStatus = "never" | "passed" | "failed" | "stale";

export interface WkilValidationError {
  component?: string;
  placeholder?: string;
  field?: string;
  paths?: string[];
  reason?: string;
}

export interface WkilValidation {
  status: WkilValidationStatus;
  checkedAt: string | null;
  httpStatus: number | null;
  schemaValid: boolean | null;
  templateReady: boolean | null;
  code: string | null;
  message: string | null;
  errors: WkilValidationError[];
  preview: string | null;
}

export interface WkilSettingsView {
  enabled: boolean;
  apiBaseUrl: string | null;
  integrationKey: string | null;
  hasSigningSecret: boolean;
  signingSecretHint: string | null;
  encryptionReady: boolean;
  /** Enabled, but the server cannot decrypt the stored secret: nothing is sent. */
  deliveryPaused: boolean;
  canEnable: boolean;
  validation: WkilValidation;
  stats: { last24h: { accepted: number; pending: number; failed: number } };
  updatedAt: string | null;
}

export interface UpdateWkilSettingsRequest {
  apiBaseUrl: string;
  integrationKey: string;
  /** Omit (or send empty) to keep the stored secret. */
  signingSecret?: string;
}

export const WKIL_TEST_TIMEOUT_MS = 30_000;

function unwrap(data: WkilSettingsView | undefined): WkilSettingsView {
  if (!data) {
    throw new ApiError(0, "استجابة غير متوقعة من الخادم");
  }
  return data;
}

/**
 * Extracts `422 VALIDATION_ERROR` field errors
 * (`error.details.errors: Array<{ field, message }>`) as a field -> message map.
 */
export function getWkilFieldErrors(error: unknown): Record<string, string> {
  if (!(error instanceof ApiError)) return {};
  if (error.status !== 422 || error.error?.code !== "VALIDATION_ERROR") return {};
  const details = error.error?.details as
    | { errors?: Array<{ field?: unknown; message?: unknown }> }
    | undefined;
  const result: Record<string, string> = {};
  for (const item of details?.errors ?? []) {
    if (typeof item?.field === "string" && typeof item?.message === "string") {
      result[item.field] ??= item.message;
    }
  }
  return result;
}

export class WkilSettingsService {
  async getSettings() {
    const response = await apiService.get<WkilSettingsView>(
      API_CONFIG.ENDPOINTS.WKIL_SETTINGS.GET
    );
    return unwrap(response.data);
  }

  async updateSettings(data: UpdateWkilSettingsRequest) {
    const body: UpdateWkilSettingsRequest = { ...data };
    if (!body.signingSecret) delete body.signingSecret;
    const response = await apiService.put<WkilSettingsView>(
      API_CONFIG.ENDPOINTS.WKIL_SETTINGS.UPDATE,
      body
    );
    return unwrap(response.data);
  }

  async testConnection() {
    // The backend makes two sequential WKIL calls (up to 10s each), so the
    // default request timeout would abort a slow but successful test.
    const response = await apiService.post<WkilSettingsView>(
      API_CONFIG.ENDPOINTS.WKIL_SETTINGS.TEST,
      undefined,
      WKIL_TEST_TIMEOUT_MS
    );
    return unwrap(response.data);
  }

  async setEnabled(enabled: boolean) {
    const response = await apiService.patch<WkilSettingsView>(
      API_CONFIG.ENDPOINTS.WKIL_SETTINGS.ENABLED,
      { enabled }
    );
    return unwrap(response.data);
  }
}

export const wkilSettingsService = new WkilSettingsService();

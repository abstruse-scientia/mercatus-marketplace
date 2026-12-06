import axios from "axios";

interface ApiErrorPayload {
  errorMessage?: unknown;
  message?: unknown;
}

/**
 * Extracts a human-readable error message from an API error response,
 * preferring `errorMessage`, then `message`, then the supplied fallback.
 */
export function getApiErrorMessage(error: unknown, fallback: string): string {
  if (axios.isAxiosError<ApiErrorPayload>(error)) {
    const data = error.response?.data;
    if (typeof data?.errorMessage === "string" && data.errorMessage) {
      return data.errorMessage;
    }
    if (typeof data?.message === "string" && data.message) {
      return data.message;
    }
  }
  return fallback;
}

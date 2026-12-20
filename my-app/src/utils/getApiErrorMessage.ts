import axios from "axios";

interface ApiErrorPayload {
  errorMessage?: unknown;
  message?: unknown;
}

/**
 * Extracts a human-readable error message from an API error response,
 * handling network/timeout errors and 5xx responses safely without exposing raw axios messages.
 */
export function getApiErrorMessage(error: unknown, fallback: string): string {
  if (!axios.isAxiosError<ApiErrorPayload>(error)) {
    return fallback;
  }

  if (!error.response) {
    return "Can't reach the server. Check your connection and retry.";
  }

  if (error.response.status >= 500) {
    return "Something went wrong on our side. Please try again.";
  }

  const data = error.response.data;
  if (typeof data?.errorMessage === "string" && data.errorMessage) {
    return data.errorMessage;
  }
  if (typeof data?.message === "string" && data.message) {
    return data.message;
  }

  return fallback;
}

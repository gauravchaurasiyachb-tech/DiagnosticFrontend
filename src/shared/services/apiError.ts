import axios from 'axios'

type ErrorBody = {
  message?: string
  data?: unknown
}

export function readApiFieldErrors(error: unknown): Record<string, string> {
  if (!axios.isAxiosError<ErrorBody>(error)) return {}
  const data = error.response?.data?.data
  if (!data || typeof data !== 'object' || Array.isArray(data)) return {}
  return Object.fromEntries(
    Object.entries(data).filter((entry): entry is [string, string] => typeof entry[1] === 'string' && entry[1].trim().length > 0)
  )
}

export const readApiError = (
  error: unknown,
  fallback = 'Something went wrong'
): string => {
  if (axios.isAxiosError(error)) {
    const responseData = error.response?.data;

    if (typeof responseData?.message === 'string' && responseData.message.trim()) {
      return responseData.message;
    }

    if (typeof responseData?.error === 'string' && responseData.error.trim()) {
      return responseData.error;
    }

    return error.message || fallback;
  }

  if (error instanceof Error) {
    return error.message;
  }

  return fallback;
};


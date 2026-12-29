import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || '/api';
const requestStartedAt = new WeakMap<object, number>();

const sensitiveField = /(^id$|user.?id|patient.?id|name|mobile|phone|email|address|pincode|birth|dob|gender|abha|uhid|registration.?number|token|password|secret|complaint|reason|allergy|diagnosis|medical|ward|bed|^q$|query|search.?term)/i;

function redact(value: unknown, fieldName = '', depth = 0): unknown {
  if (sensitiveField.test(fieldName)) return '[REDACTED]';
  if (depth > 6) return '[TRUNCATED]';
  if (Array.isArray(value)) return value.map((item) => redact(item, '', depth + 1));
  if (value && typeof value === 'object') {
    return Object.fromEntries(
      Object.entries(value).map(([key, nested]) => [key, redact(nested, key, depth + 1)])
    );
  }
  if (typeof value === 'string' && value.length > 200) return `${value.slice(0, 200)}…`;
  return value;
}

function parseRequestBody(data: unknown): unknown {
  if (typeof data !== 'string') return data;
  try {
    return JSON.parse(data);
  } catch {
    return '[non-JSON request body omitted]';
  }
}

function logRequest(config: { method?: string; url?: string; params?: unknown; data?: unknown }) {
  if (!import.meta.env.DEV) return;
  const method = (config.method || 'GET').toUpperCase();
  const url = (config.url || '').split('?')[0];
  console.groupCollapsed(`[API request] ${method} ${url}`);
  console.info({ method, url, params: redact(config.params), payload: redact(parseRequestBody(config.data)) });
  console.groupEnd();
}

function logResponse(
  kind: 'response' | 'error',
  config: { method?: string; url?: string } | undefined,
  status: number | undefined,
  data: unknown,
) {
  if (!import.meta.env.DEV) return;
  const method = (config?.method || 'GET').toUpperCase();
  const url = (config?.url || '').split('?')[0];
  const startedAt = config ? requestStartedAt.get(config) : undefined;
  console.groupCollapsed(`[API ${kind}] ${method} ${url} → ${status ?? 'no response'}`);
  console.info({
    method,
    url,
    status,
    durationMs: startedAt === undefined ? undefined : Math.round(performance.now() - startedAt),
    response: redact(data),
  });
  console.groupEnd();
}

const apiClient = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 30000,
});

// Request Interceptor - Add JWT token
apiClient.interceptors.request.use(
  (config) => {
    requestStartedAt.set(config, performance.now());
    logRequest(config);
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Response Interceptor - Handle 401
apiClient.interceptors.response.use(
  (response) => {
    logResponse('response', response.config, response.status, response.data);
    return response;
  },
  async (error) => {
    logResponse('error', error.config, error.response?.status, error.response?.data);
    if (error.response?.status === 401) {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

export default apiClient;

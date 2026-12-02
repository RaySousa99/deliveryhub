const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000/api/v1";
let csrfPromise: Promise<string> | null = null;

async function csrfHeaders(): Promise<Record<string, string>> {
  if (!csrfPromise) {
    csrfPromise = fetch(`${API_URL}/accounts/csrf/`, { credentials: "include", cache: "no-store" })
      .then(async (response) => {
        if (!response.ok) throw new Error("Não foi possível iniciar a sessão segura.");
        return ((await response.json()) as { csrfToken: string }).csrfToken;
      })
      .catch((error) => { csrfPromise = null; throw error; });
  }
  return { "X-CSRFToken": await csrfPromise };
}

function extrairMensagem(detail: unknown, status: number): string {
  if (typeof detail === "string") return detail;
  if (Array.isArray(detail) && detail.length) return extrairMensagem(detail[0], status);
  if (detail && typeof detail === "object" && "detail" in detail) {
    const interno = (detail as { detail: unknown }).detail;
    if (typeof interno === "string") return interno;
  }
  if (detail && typeof detail === "object") {
    const primeiro = Object.values(detail)[0];
    if (primeiro !== undefined) return extrairMensagem(primeiro, status);
  }
  return `Erro na API (${status})`;
}

export class ApiError extends Error {
  status: number;
  detail: unknown;

  get code(): string | undefined {
    return this.detail && typeof this.detail==='object' && 'code' in this.detail && typeof this.detail.code==='string' ? this.detail.code : undefined;
  }

  constructor(status: number, detail: unknown) {
    super(extrairMensagem(detail, status));
    this.status = status;
    this.detail = detail;
  }
}

async function parseBody(response: Response) {
  const text = await response.text();
  if (!text) return null;
  try {
    return JSON.parse(text);
  } catch {
    return text;
  }
}

function toBody(body: unknown): BodyInit | undefined {
  if (body === undefined) return undefined;
  return body instanceof FormData ? body : JSON.stringify(body);
}

interface ApiClientConfig {
  /** Requests whose path starts with this prefix skip the auto-refresh-and-retry on 401
   * (avoids an infinite loop when the auth endpoints themselves 401). */
  authPrefix: string;
  /** Endpoint hit to silently refresh the access token before retrying a 401'd request. */
  refreshPath: string;
}

export function createApiClient({ authPrefix, refreshPath }: ApiClientConfig) {
  let renovacao: Promise<Response> | null = null;
  async function request<T>(path: string, options: RequestInit = {}, retry = true): Promise<T> {
    const isFormData = options.body instanceof FormData;
    const protection = ["GET", "HEAD", "OPTIONS"].includes(options.method ?? "GET") ? {} : await csrfHeaders();
    const response = await fetch(`${API_URL}${path}`, {
      ...options,
      credentials: "include",
      headers: {
        ...protection,
        ...(options.body && !isFormData ? { "Content-Type": "application/json" } : {}),
        ...options.headers,
      },
    });

    if (response.status === 401 && retry && !path.startsWith(authPrefix)) {
      if (!renovacao) renovacao = fetch(`${API_URL}${refreshPath}`, {
        method: "POST",
        credentials: "include",
        headers: await csrfHeaders(),
      }).finally(() => {renovacao=null;});
      const refreshed = await renovacao;
      if (refreshed.ok) {
        return request<T>(path, options, false);
      }
    }

    if (!response.ok) {
      const detail = await parseBody(response);
      if (response.status===403 && retry && detail?.detail?.startsWith('Verificação de segurança inválida')) {
        csrfPromise=null;
        return request<T>(path, options, false);
      }
      throw new ApiError(response.status, detail);
    }

    if (response.status === 204) return null as T;
    return (await parseBody(response)) as T;
  }

  return {
    get: <T>(path: string) => request<T>(path),
    post: <T>(path: string, body?: unknown, headers?: HeadersInit) => request<T>(path, { method: "POST", body: toBody(body), headers }),
    put: <T>(path: string, body?: unknown) => request<T>(path, { method: "PUT", body: toBody(body) }),
    patch: <T>(path: string, body?: unknown) => request<T>(path, { method: "PATCH", body: toBody(body) }),
    delete: <T>(path: string) => request<T>(path, { method: "DELETE" }),
  };
}

export const apiClient = createApiClient({ authPrefix: "/accounts/auth/", refreshPath: "/accounts/auth/refresh/" });

export function mediaUrl(path?: string | null): string | undefined {
  if (!path) return undefined;
  if (path.startsWith("http")) return path;
  const origin = API_URL.replace(/\/api\/v1\/?$/, "");
  return `${origin}${path}`;
}

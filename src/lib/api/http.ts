/** Paths go through the Vite dev proxy (vite.config.ts), so there is no CORS in development. */
export const GENERATOR_BASE = '/generator-api/api/v1'
export const ENGINE_BASE = '/engine-api/api/v1'

export class ApiError extends Error {
  readonly status: number
  constructor(status: number, message: string) {
    super(message)
    this.status = status
  }
}

async function errorMessage(res: Response): Promise<string> {
  try {
    const body = await res.json()
    // FastAPI: {detail: "..."} or {detail: [{msg: "..."}]}
    if (typeof body.detail === 'string') return body.detail
    if (Array.isArray(body.detail)) return body.detail.map((d: { msg: string }) => d.msg).join('; ')
  } catch {
    /* not JSON */
  }
  return res.statusText || `HTTP ${res.status}`
}

export async function request<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, init)
  if (!res.ok) throw new ApiError(res.status, await errorMessage(res))
  return res.json() as Promise<T>
}

export async function requestBlob(url: string): Promise<Blob> {
  const res = await fetch(url)
  if (!res.ok) throw new ApiError(res.status, await errorMessage(res))
  return res.blob()
}

import { GENERATOR_BASE, request, requestBlob } from './http'
import type { Catalog, CreateDatasetBody, Dataset, Preset, TransactionPage } from './types'

export const generatorApi = {
  catalog: () => request<Catalog>(`${GENERATOR_BASE}/catalog`),
  presets: () => request<Preset[]>(`${GENERATOR_BASE}/presets`),
  createDataset: (body: CreateDatasetBody) =>
    request<Dataset>(`${GENERATOR_BASE}/datasets`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    }),
  dataset: (id: string) => request<Dataset>(`${GENERATOR_BASE}/datasets/${id}`),
  transactions: (id: string, limit = 20, offset = 0) =>
    request<TransactionPage>(
      `${GENERATOR_BASE}/datasets/${id}/transactions?limit=${limit}&offset=${offset}`,
    ),
  /** URL for a plain <a download> link. */
  csvUrl: (id: string) => `${GENERATOR_BASE}/datasets/${id}/csv`,
  csvBlob: (id: string) => requestBlob(`${GENERATOR_BASE}/datasets/${id}/csv`),
}

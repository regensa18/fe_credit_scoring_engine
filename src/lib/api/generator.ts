import { GENERATOR_BASE, request, requestBlob } from './http'
import type {
  Catalog,
  CreateDatasetBody,
  CustomDatasetBody,
  Dataset,
  Glossary,
  Preset,
  TransactionPage,
} from './types'

/** With `app`, only the export of that payment app. */
const csvUrl = (id: string, app?: string) => `${GENERATOR_BASE}/datasets/${id}/csv${app ? `?app=${app}` : ''}`

export const generatorApi = {
  catalog: () => request<Catalog>(`${GENERATOR_BASE}/catalog`),
  presets: () => request<Preset[]>(`${GENERATOR_BASE}/presets`),
  createDataset: (body: CreateDatasetBody) =>
    request<Dataset>(`${GENERATOR_BASE}/datasets`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    }),
  createCustomDataset: (body: CustomDatasetBody) =>
    request<Dataset>(`${GENERATOR_BASE}/datasets/custom`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    }),
  glossary: (lang: 'id' | 'en') => request<Glossary>(`${GENERATOR_BASE}/glossary?lang=${lang}`),
  dataset: (id: string) => request<Dataset>(`${GENERATOR_BASE}/datasets/${id}`),
  transactions: (id: string, limit = 20, offset = 0) =>
    request<TransactionPage>(`${GENERATOR_BASE}/datasets/${id}/transactions?limit=${limit}&offset=${offset}`),
  /** URL for a plain <a download> link. */
  csvUrl,
  csvBlob: (id: string, app?: string) => requestBlob(csvUrl(id, app)),
}

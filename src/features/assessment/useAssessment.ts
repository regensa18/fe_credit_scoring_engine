import { useQuery } from '@tanstack/react-query'
import { engineApi } from '@/lib/api/engine'
import { generatorApi } from '@/lib/api/generator'
import type { Assessment, Dataset } from '@/lib/api/types'
import type { AssessmentSet } from '@/lib/apps'
import type { MerchantProfile } from '@/store/wizard'

/** FE-006: the loading screen stays up at least this long, even if the engine is faster. */
export const MIN_LOADING_MS = 2200

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

async function assessDataset(dataset: Dataset, profile: MerchantProfile): Promise<AssessmentSet> {
  const assess = (files: { csv: Blob; filename: string }[]): Promise<Assessment> =>
    engineApi.assess({
      files,
      asOf: dataset.summary.suggested_as_of,
      yearsOperated: profile.yearsOperated,
      location: profile.location,
    })
  const whole = async () =>
    assess([{ csv: await generatorApi.csvBlob(dataset.dataset_id), filename: `${dataset.merchant_id}.csv` }])

  const apps = dataset.apps ?? []
  if (apps.length < 2) return { combined: await whole(), apps: [] }

  // FE-026: each app on its own, and all of them together; the engine does the combining.
  const files = await Promise.all(
    apps.map(async (app) => ({ csv: await generatorApi.csvBlob(dataset.dataset_id, app.key), filename: `${app.name}.csv` })),
  )
  const [combined, ...each] = await Promise.all([assess(files), ...files.map((f) => assess([f]))])
  return {
    // An engine before TD-024 silently reads only one of the files. Give it the whole history instead.
    combined: combined.sources ? combined : await whole(),
    apps: apps.map((app, i) => ({ app, assessment: each[i] })),
  }
}

/**
 * Relays the generated CSV to the engine (FE-003): download it from the generator as a Blob,
 * then upload it to POST /assessments with as_of = the dataset's period end.
 *
 * This is a POST, but it is modelled as a query: it is idempotent for our purpose, and a query
 * de-duplicates the double effect run of React StrictMode and gives retry/refetch for free.
 * gcTime 0 means coming back to this step runs a fresh assessment, unless the officer already took
 * a result to step 4: that one is passed as `known` and shown again (FE-025).
 */
export function useAssessment(dataset: Dataset | null, profile: MerchantProfile | null, known: AssessmentSet | null = null) {
  return useQuery({
    queryKey: ['assessment', dataset?.dataset_id, profile],
    enabled: !!dataset && !!profile,
    initialData: known ?? undefined,
    staleTime: Infinity,
    gcTime: 0,
    retry: false,
    queryFn: async () => {
      const [result] = await Promise.all([assessDataset(dataset!, profile!), sleep(MIN_LOADING_MS)])
      return result
    },
  })
}

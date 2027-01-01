// Mirrors the backend response models. Source of truth:
//   generator: qris_synthetic_data_generation/api/schemas.py   (http://localhost:8001/docs)
//   engine:    qris-credit-scoring-engine/adapters/http/schemas.py (http://localhost:8000/docs)

// ---------- generator ----------
/** The engine decision a dataset is expected to get; 'unknown' when a custom pattern is set. */
export type ExpectedDecision = 'eligible' | 'manual_review' | 'not_eligible' | 'not_assessed' | 'unknown'

export interface Shock {
  date: string
  duration_days: number
  recovery: 'full' | 'partial' | 'none'
}

export interface DatasetParams {
  archetype: string
  business_type: string
  scale: string
  location_type: string
  days: number
  start_date: string
  seed: number | null
  shock: Shock | null
  /** Customers move from payment app A to B; null or missing = one app. */
  app_shift?: { start_share_b: number; end_share_b: number } | null
}

export interface Preset {
  id: string
  group: 'standard' | 'with_shock' | 'data_coverage'
  params: DatasetParams
  expected_decision: ExpectedDecision
}

export interface Catalog {
  archetypes: {
    key: string
    kind: 'continuous' | 'event'
    trend_slope: number | null
    noise_sigma: number | null
    expected_decision: ExpectedDecision
  }[]
  business_types: { key: string; label: string; mcc: string; typical_archetypes: string[] }[]
  scales: { key: string; base_daily_revenue: number; mean_tx_per_day: number }[]
  location_types: { key: string; weekday_mult: number; weekend_mult: number }[]
  shock_recoveries: string[]
  defaults: { days: number; start_date: string }
  advanced_defaults: Record<string, unknown>
  limits: Record<string, { min: number; max: number }>
}

/** POST /datasets/custom. Every `advanced` field is optional; left out = archetype/scale default. */
export interface CustomDatasetBody {
  general: Omit<DatasetParams, 'seed' | 'app_shift'>
  advanced?: {
    seed?: number
    merchant?: { merchant_id?: string; business_name?: string }
    volume?: { base_daily_revenue?: number; mean_tx_per_day?: number; amount_spread_sigma?: number }
    pattern?: {
      trend_slope?: number
      noise_sigma?: number
      seasonal?: { peak_date: string; amplitude: number; width_days?: number }
    }
    holidays?: string[]
    event?: {
      n_events?: number
      event_revenue?: number
      duration_min?: number
      duration_max?: number
      noise_sigma?: number
    }
  }
}

/** GET /glossary: plain-language help for every request param. */
export interface GlossaryField {
  path: string
  label: string
  description: string
  unit: string | null
  default: unknown
  default_note: string | null
  example: unknown
  required: boolean
  min: number | null
  min_exclusive: boolean
  max: number | null
  max_exclusive: boolean
  values: { key: string; label: string; description: string }[] | null
}

export interface Glossary {
  lang: 'id' | 'en'
  sections: { key: string; title: string; description: string; fields: GlossaryField[] }[]
}

export interface DatasetSummary {
  rows: number
  period_start: string
  period_end: string
  first_transaction_date: string | null
  last_transaction_date: string | null
  active_days: number
  total_days: number
  total_revenue: number
  avg_daily_revenue: number
  suggested_as_of: string
}

export interface SuggestedProfile {
  business_name: string
  business_type: string
  business_type_label: string
  mcc: string
  scale: string
  location_type: string
}

export interface DatasetApp {
  key: string
  name: string
  summary: DatasetSummary
}

export interface Dataset {
  dataset_id: string
  merchant_id: string
  preset_id: string | null
  params: DatasetParams
  expected_decision: ExpectedDecision
  summary: DatasetSummary
  /** What each payment app sees; empty for one app. Optional: older generators don't send it. */
  apps?: DatasetApp[]
  suggested_profile: SuggestedProfile
  advanced?: CustomDatasetBody['advanced'] | null
  created_at: string
}

export interface TransactionPage {
  total: number
  limit: number
  offset: number
  rows: Record<string, string | number | null>[]
}

export type CreateDatasetBody = { preset_id: string } | { params: Partial<DatasetParams> }

// ---------- engine ----------
export type Decision = 'eligible' | 'manual_review' | 'not_eligible' | 'not_assessed'

/** The same finding for two readers (engine TD-017, FE-017). */
export interface Explanation {
  /** For the BPR loan officer: measured values and limits. */
  loan_officer: string
  /** For the business owner: plain words, no limits, a tip when a check fails. */
  merchant: string
}

export type Audience = keyof Explanation

export interface RuleOutcome {
  rule: string
  applicable: boolean
  passed: boolean
  points: number
  max_points: number
  blocks_approval: boolean
  explanation: Explanation
  /** In English (engine TD-022). Optional, like the other `_en` fields: older engines don't send it. */
  explanation_en?: Explanation
}

export interface ScoringConfig {
  scale_max: number
  eligible_threshold: number
  review_threshold: number
}

export interface Assessment {
  merchant_id: string
  engine: string
  as_of: string
  score: number | null
  /** Set when the business stopped selling, so it gets no score (engine TD-021). Optional: older engines don't send it. */
  score_hold?: ScoreHold | null
  decision: Decision
  reason: string | null
  reason_en?: string | null
  summary: Explanation
  summary_en?: Explanation
  approval_blocked_by: string[]
  rules: RuleOutcome[]
  scoring: ScoringConfig & { best_possible: number }
  /** Sales in rupiah counted back from as_of, 30 days as a month; null when not assessed. Optional: older engines don't send it. */
  revenue_facts?: RevenueFacts | null
  /** The uploaded files (engine TD-024). Optional: older engines read only one file and don't send it. */
  sources?: SourceFile[]
}

export interface SourceFile {
  name: string
  transactions: number
  first_date: string
  last_date: string
}

export interface ScoreHold {
  days_without_sales: number
  /** First day without sales, YYYY-MM-DD */
  since: string
}

/** Sales in one calendar month (engine TD-023). */
export interface MonthlyRevenue {
  /** YYYY-MM */
  month: string
  revenue: number
  days_covered: number
  days_in_month: number
}

export interface RevenueFacts {
  period_days: number
  avg_month: number
  last_30_days: number
  avg_month_last_90_days: number
  avg_month_first_90_days: number
  /** last 90 days / first 90 days - 1; null if the first 90 days had no sales */
  change_first_to_last_90_days: number | null
  /** Calendar months, oldest first, empty months included. Optional: older engines don't send it. */
  monthly?: MonthlyRevenue[]
}

export interface RulesResponse {
  rules: {
    name: string
    weight_if_passed: number | null
    weight_if_failed: number | null
    limits: Record<string, number>
    blocks_approval: boolean
  }[]
  scoring: ScoringConfig
}

// Mirrors the backend response models. Source of truth:
//   generator: qris_synthetic_data_generation/api/schemas.py   (http://localhost:8001/docs)
//   engine:    qris-credit-scoring-engine/adapters/http/schemas.py (http://localhost:8000/docs)

// ---------- generator ----------
export type ExpectedEligible = boolean | string // string = "ambiguous — ..."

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
}

export interface Preset {
  id: string
  group: 'standard' | 'with_shock'
  params: DatasetParams
  expected_eligible: ExpectedEligible
}

export interface Catalog {
  archetypes: {
    key: string
    kind: 'continuous' | 'event'
    trend_slope: number | null
    noise_sigma: number | null
    expected_eligible: ExpectedEligible
  }[]
  business_types: { key: string; label: string; mcc: string; typical_archetypes: string[] }[]
  scales: { key: string; base_daily_revenue: number; mean_tx_per_day: number }[]
  location_types: { key: string; weekday_mult: number; weekend_mult: number }[]
  shock_recoveries: string[]
  defaults: { days: number; start_date: string }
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

export interface Dataset {
  dataset_id: string
  merchant_id: string
  preset_id: string | null
  params: DatasetParams
  expected_eligible: ExpectedEligible
  summary: DatasetSummary
  suggested_profile: SuggestedProfile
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

export interface RuleOutcome {
  rule: string
  applicable: boolean
  passed: boolean
  points: number
  max_points: number
  blocks_approval: boolean
  explanation: string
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
  decision: Decision
  reason: string | null
  approval_blocked_by: string[]
  rules: RuleOutcome[]
  scoring: ScoringConfig & { best_possible: number }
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

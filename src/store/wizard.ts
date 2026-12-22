import { create } from 'zustand'
import type { Dataset } from '@/lib/api/types'

export type Step = 1 | 2 | 3

export interface MerchantProfile {
  businessName: string
  ownerName: string
  businessType: string
  scale: string
  location: string
  city: string
  yearsOperated: number
}

interface WizardState {
  step: Step
  dataset: Dataset | null
  profile: MerchantProfile | null
  goTo: (step: Step) => void
  chooseDataset: (dataset: Dataset) => void
  submitProfile: (profile: MerchantProfile) => void
  reset: () => void
}

const initial = { step: 1 as Step, dataset: null, profile: null }

export const useWizard = create<WizardState>()((set) => ({
  ...initial,
  goTo: (step) => set({ step }),
  // A new dataset invalidates any profile filled in for the previous one.
  chooseDataset: (dataset) => set({ dataset, profile: null }),
  submitProfile: (profile) => set({ profile, step: 3 }),
  reset: () => set(initial),
}))

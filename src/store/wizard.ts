import { create } from 'zustand'
import type { CustomForm } from '@/features/dataset/customize/buildBody'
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
  /** Which way the last move went, so the page transition slides the right way (FE-014). */
  direction: 1 | -1
  dataset: Dataset | null
  profile: MerchantProfile | null
  /** The last "Atur sendiri" form, so going back to step 1 shows what was filled in. */
  customForm: CustomForm | null
  goTo: (step: Step) => void
  /** Store a freshly generated dataset and move on to step 2. */
  chooseDataset: (dataset: Dataset) => void
  submitProfile: (profile: MerchantProfile) => void
  saveCustomForm: (form: CustomForm) => void
  reset: () => void
}

const initial = { step: 1 as Step, direction: 1 as const, dataset: null, profile: null, customForm: null }

export const useWizard = create<WizardState>()((set) => ({
  ...initial,
  goTo: (step) => set((s) => ({ step, direction: step >= s.step ? 1 : -1 })),
  // A new dataset invalidates any profile filled in for the previous one.
  chooseDataset: (dataset) => set({ dataset, profile: null, step: 2, direction: 1 }),
  submitProfile: (profile) => set({ profile, step: 3, direction: 1 }),
  saveCustomForm: (customForm) => set({ customForm }),
  reset: () => set({ ...initial, direction: -1 }),
}))

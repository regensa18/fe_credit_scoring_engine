import { create } from 'zustand'
import type { CustomForm } from '@/features/dataset/customize/buildBody'
import type { DecisionDraft, DecisionForm } from '@/features/decision/schema'
import type { Dataset } from '@/lib/api/types'
import type { AssessmentSet } from '@/lib/apps'
import { trailNumber } from '@/lib/decision'

export type Step = 1 | 2 | 3 | 4

export interface MerchantProfile {
  businessName: string
  ownerName: string
  businessType: string
  scale: string
  location: string
  city: string
  yearsOperated: number
}

/** A saved recommendation. It lives in the browser tab only: nothing is stored on a server (FE-025). */
export interface DecisionRecord extends DecisionForm {
  number: string
  savedAt: Date
}

interface WizardState {
  step: Step
  /** Which way the last move went, so the page transition slides the right way (FE-014). */
  direction: 1 | -1
  dataset: Dataset | null
  profile: MerchantProfile | null
  /** The last "Atur sendiri" form, so going back to step 1 shows what was filled in. */
  customForm: CustomForm | null
  /** The result the officer took to step 4, so the decision is about exactly what they saw. */
  results: AssessmentSet | null
  /** The area chosen on the result page; its question joins the survey findings (FE-027). */
  area: string | null
  decisionDraft: DecisionDraft | null
  decisionRecord: DecisionRecord | null
  goTo: (step: Step) => void
  /** Store a freshly generated dataset and move on to step 2. */
  chooseDataset: (dataset: Dataset) => void
  submitProfile: (profile: MerchantProfile) => void
  saveCustomForm: (form: CustomForm) => void
  /** Step 3 -> 4. The decision is always about the combined result (FE-026). */
  startDecision: (results: AssessmentSet) => void
  /** A saved decision was about another area, so it goes; the draft stays. */
  chooseArea: (area: string | null) => void
  saveDraft: (draft: DecisionDraft) => void
  recordDecision: (form: DecisionForm) => void
  /** Back to the form, filled in; saving again makes a new trail with its own number. */
  editDecision: () => void
  reset: () => void
}

const noDecision = { results: null, area: null, decisionDraft: null, decisionRecord: null }
const initial = { step: 1 as Step, direction: 1 as const, dataset: null, profile: null, customForm: null, ...noDecision }

const sameProfile = (a: MerchantProfile | null, b: MerchantProfile) =>
  !!a && (Object.keys(b) as (keyof MerchantProfile)[]).every((k) => a[k] === b[k])

export const useWizard = create<WizardState>()((set) => ({
  ...initial,
  goTo: (step) => set((s) => ({ step, direction: step >= s.step ? 1 : -1 })),
  // A new dataset invalidates any profile filled in for the previous one.
  chooseDataset: (dataset) => set({ dataset, profile: null, step: 2, direction: 1, ...noDecision }),
  // So does a changed profile: the decision was about the earlier one.
  submitProfile: (profile) =>
    set((s) => ({ profile, step: 3, direction: 1, ...(sameProfile(s.profile, profile) ? {} : noDecision) })),
  saveCustomForm: (customForm) => set({ customForm }),
  startDecision: (results) => set({ results, step: 4, direction: 1 }),
  chooseArea: (area) => set({ area, decisionRecord: null }),
  saveDraft: (decisionDraft) => set({ decisionDraft }),
  recordDecision: (form) => {
    const savedAt = new Date()
    set({ decisionDraft: form, decisionRecord: { ...form, savedAt, number: trailNumber(savedAt) } })
  },
  editDecision: () => set({ decisionRecord: null }),
  reset: () => set({ ...initial, direction: -1 }),
}))

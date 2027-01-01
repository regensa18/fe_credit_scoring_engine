import { useWizard } from '@/store/wizard'
import { StepNav } from '@/features/wizard/StepNav'
import { DecisionFormView } from './DecisionFormView'
import { DecisionTrail } from './DecisionTrail'

/** Step 4 (FE-025): the officer's findings and recommendation, then the trail to print. */
export function DecisionStep() {
  const { dataset, profile, results, decisionRecord, goTo } = useWizard()
  // Guard: step 4 without a result (should not happen through the wizard) sends the user back.
  if (!dataset || !profile || !results) return <StepNav onBack={() => goTo(3)} />
  const assessment = results.combined
  return decisionRecord ? (
    <DecisionTrail dataset={dataset} profile={profile} assessment={assessment} record={decisionRecord} />
  ) : (
    <DecisionFormView assessment={assessment} />
  )
}

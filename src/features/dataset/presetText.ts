import { CalendarClock, CircleCheck, Smartphone, type LucideIcon } from 'lucide-react'
import type { Preset } from '@/lib/api/types'
import { ARCHETYPE_ICONS } from './archetypeIcon'

/** i18n keys and icon of a preset card: normally its sales pattern, for a data sample what is special about the data (FE-024, FE-026). */
export function presetText(preset: Preset): { name: string; desc: string; icon: LucideIcon } {
  if (preset.expected_decision === 'not_assessed')
    return { name: 'dataset.shortHistory.name', desc: 'dataset.shortHistory.desc', icon: CalendarClock }
  if (preset.params.app_shift) return { name: 'dataset.twoApps.name', desc: 'dataset.twoApps.desc', icon: Smartphone }
  const { archetype } = preset.params
  return {
    name: `archetypes.${archetype}.name`,
    desc: `archetypes.${archetype}.desc`,
    icon: ARCHETYPE_ICONS[archetype] ?? CircleCheck,
  }
}

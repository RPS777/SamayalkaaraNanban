import { saveProfile, type Schemas } from '../api/client'

/** Saves a few changes. The server replaces the whole profile, so everything else is sent back as it was. */
export function changeProfile(profile: Schemas['Profile'], changes: Partial<Schemas['ProfileInput']>) {
  const { estimated_kcal, ...answers } = profile
  // Someone using the estimate gets a new one when their details change. Their own number stays.
  const calories = answers.maintenance_kcal === estimated_kcal ? null : answers.maintenance_kcal
  return saveProfile({ ...answers, maintenance_kcal: calories, ...changes })
}

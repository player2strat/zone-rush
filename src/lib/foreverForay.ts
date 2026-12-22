// =============================================================================
// Forever Foray — the on/off switch
//
// Firestore layout (rules: "App switches" in firestore.rules):
//   app_config/forever_foray                 { enabled, updated_at, updated_by }
//   app_config/forever_foray/testers/{uid}   { name, email, added_at }
//
// OFF: only admins and named testers see Forever Foray. GMs and players don't.
// ON:  every signed-in user sees it.
// If the switch can't be read (missing, offline, rules not published), it
// counts as OFF.
// =============================================================================

import { collection, doc } from 'firebase/firestore'
import { db } from './firebase'

export const FOREVER_FORAY_PATH = '/forever'
export const FOREVER_FORAY_ADMIN_PATH = '/admin/forever-foray'

export const foreverForayRef = () => doc(db, 'app_config', 'forever_foray')
export const foreverForayTestersRef = () => collection(db, 'app_config', 'forever_foray', 'testers')
export const foreverForayTesterRef = (uid: string) => doc(db, 'app_config', 'forever_foray', 'testers', uid)

/** The one place that decides who sees Forever Foray. GMs get no special pass. */
export function canSeeForeverForay({ enabled, role, isTester }: {
  enabled: boolean
  role: string | null
  isTester: boolean
}): boolean {
  return enabled || role === 'admin' || isTester
}

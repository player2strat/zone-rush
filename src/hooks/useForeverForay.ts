// =============================================================================
// Can the signed-in user see Forever Foray right now?
// Listens live, so flipping the switch updates phones that are already open.
// Any read error counts as "no".
// =============================================================================

import { useEffect, useState } from 'react'
import { onSnapshot } from 'firebase/firestore'
import { auth } from '../lib/firebase'
import { canSeeForeverForay, foreverForayRef, foreverForayTesterRef } from '../lib/foreverForay'
import { useUserRole } from './useUserRole'

export function useForeverForay(): { visible: boolean; loading: boolean } {
  const { role, loading: roleLoading } = useUserRole()
  // null = not loaded yet
  const [enabled, setEnabled] = useState<boolean | null>(null)
  const [isTester, setIsTester] = useState<boolean | null>(null)
  const uid = auth.currentUser?.uid

  useEffect(() => {
    if (!uid) return
    const stopSwitch = onSnapshot(
      foreverForayRef(),
      (snap) => setEnabled(snap.data()?.enabled === true),
      () => setEnabled(false),
    )
    const stopTester = onSnapshot(
      foreverForayTesterRef(uid),
      (snap) => setIsTester(snap.exists()),
      () => setIsTester(false),
    )
    return () => { stopSwitch(); stopTester() }
  }, [uid])

  const loading = !!uid && (roleLoading || enabled === null || isTester === null)
  const visible = !!uid && !loading && canSeeForeverForay({ enabled: !!enabled, role, isTester: !!isTester })
  return { visible, loading }
}

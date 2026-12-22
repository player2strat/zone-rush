// =============================================================================
// Wraps every Forever Foray screen. Anyone who can't see it right now is sent
// home, even if they type the address in.
// =============================================================================

import type { ReactNode } from 'react'
import { Navigate } from 'react-router-dom'
import { useForeverForay } from '../hooks/useForeverForay'

export default function ForeverForayGuard({ children }: { children: ReactNode }) {
  const { visible, loading } = useForeverForay()
  if (loading) return <div style={{ minHeight: '100vh', background: 'var(--paper)' }} />
  if (!visible) return <Navigate to="/" replace />
  return <>{children}</>
}

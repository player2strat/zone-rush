// =============================================================================
// Forever Foray — home screen (placeholder)
// The launch-weekend screens get built from here. Gated by ForeverForayGuard.
// =============================================================================

import { useNavigate } from 'react-router-dom'

export default function ForeverForayPage() {
  const navigate = useNavigate()
  return (
    <div style={{
      minHeight: '100vh', background: 'var(--paper)', color: 'var(--ink)',
      fontFamily: "'Helvetica Neue', Helvetica, Arial, sans-serif", padding: '24px 16px',
    }}>
      <div style={{ maxWidth: 560, margin: '0 auto' }}>
        <button
          onClick={() => navigate('/')}
          style={{ background: 'none', border: 'none', color: 'var(--ink-faint)', cursor: 'pointer', fontFamily: 'inherit', fontSize: '0.85rem', padding: 0, marginBottom: 12 }}
        >
          ← Home
        </button>
        <h1 style={{ fontSize: '1.5rem', fontWeight: 800, margin: '0 0 4px' }}>Forever Foray</h1>
        <p style={{ color: 'var(--ink-muted)', fontSize: '0.9rem', lineHeight: 1.5 }}>Coming soon.</p>
      </div>
    </div>
  )
}

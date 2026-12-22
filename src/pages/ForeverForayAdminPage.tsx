// =============================================================================
// Forever Foray switch (admins only)
// Turns Forever Foray on or off for everyone, and keeps the short list of
// testers who can see it while it's off. The Firestore rules enforce the same
// thing: only an admin can write any of this.
// =============================================================================

import { useEffect, useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  collection, deleteDoc, getDocs, limit, onSnapshot, query, serverTimestamp, setDoc, where,
} from 'firebase/firestore'
import { auth, db } from '../lib/firebase'
import {
  FOREVER_FORAY_PATH, foreverForayRef, foreverForayTesterRef, foreverForayTestersRef,
} from '../lib/foreverForay'
import { useToast } from '../hooks/useToast'

interface Tester { uid: string; name: string; email: string }

export default function ForeverForayAdminPage() {
  const navigate = useNavigate()
  const toast = useToast()
  const [enabled, setEnabled] = useState<boolean | null>(null)   // null = loading
  const [testers, setTesters] = useState<Tester[]>([])
  const [email, setEmail] = useState('')
  const [busy, setBusy] = useState(false)
  const [loadError, setLoadError] = useState(false)

  useEffect(() => {
    const stopSwitch = onSnapshot(
      foreverForayRef(),
      (snap) => setEnabled(snap.data()?.enabled === true),
      () => setLoadError(true),
    )
    const stopTesters = onSnapshot(
      foreverForayTestersRef(),
      (snap) => setTesters(snap.docs.map((d) => ({
        uid: d.id, name: d.data().name ?? '', email: d.data().email ?? '',
      }))),
      () => setLoadError(true),
    )
    return () => { stopSwitch(); stopTesters() }
  }, [])

  // Runs one save at a time and reports a failure instead of hiding it.
  async function save(action: () => Promise<void>) {
    setBusy(true)
    try {
      await action()
    } catch (err) {
      console.error('Forever Foray save failed:', err)
      toast.error('That did not save. Check your connection and try again.')
    } finally {
      setBusy(false)
    }
  }

  function flip() {
    const next = !enabled
    if (!window.confirm(next
      ? 'Turn Forever Foray ON? Every player and GM will see it right away.'
      : 'Turn Forever Foray OFF? Only admins and testers will still see it.')) return
    void save(async () => {
      await setDoc(foreverForayRef(), {
        enabled: next,
        updated_at: serverTimestamp(),
        updated_by: auth.currentUser?.uid ?? null,
      })
      toast.success(next ? 'Forever Foray is on.' : 'Forever Foray is off.')
    })
  }

  function addTester(e: FormEvent) {
    e.preventDefault()
    const typed = email.trim()
    if (!typed) return
    void save(async () => {
      // Emails are stored as typed at signup, so try lowercase too.
      const found = await getDocs(query(
        collection(db, 'users'),
        where('email', 'in', [...new Set([typed, typed.toLowerCase()])]),
        limit(1),
      ))
      if (found.empty) {
        toast.error('No Foray account uses that email. They need to sign up first.')
        return
      }
      const person = found.docs[0]
      await setDoc(foreverForayTesterRef(person.id), {
        name: person.data().display_name ?? '',
        email: person.data().email ?? typed,
        added_at: serverTimestamp(),
      })
      setEmail('')
    })
  }

  const card = {
    background: 'var(--surface)', border: '1px solid var(--line)', borderRadius: 12, padding: 16, marginTop: 16,
  }
  const ready = enabled !== null && !loadError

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
        <h1 style={{ fontSize: '1.5rem', fontWeight: 800, margin: 0 }}>Forever Foray</h1>

        {loadError && (
          <p role="alert" style={{ color: 'var(--red-deep)', fontSize: '0.85rem', lineHeight: 1.5 }}>
            Couldn't read the switch, so Forever Foray counts as off. If this is the first time, publish the
            latest firestore.rules in the Firebase console, then reload.
          </p>
        )}

        <div style={{ ...card, display: 'flex', alignItems: 'center', gap: 16 }}>
          <div style={{ flex: 1 }}>
            <div style={{ fontWeight: 700 }}>
              {!ready ? (loadError ? 'Unavailable' : 'Loading...') : enabled ? 'On for everyone' : 'Off'}
            </div>
            <div style={{ color: 'var(--ink-muted)', fontSize: '0.85rem', marginTop: 4, lineHeight: 1.5 }}>
              {ready && (enabled
                ? 'Every player and GM can see it.'
                : 'Hidden from players and GMs. Admins and the testers below can see it.')}
            </div>
          </div>
          <button
            role="switch"
            aria-checked={!!enabled}
            aria-label="Forever Foray"
            disabled={!ready || busy}
            onClick={flip}
            style={{
              width: 56, height: 32, borderRadius: 16, border: 'none', padding: 3, flexShrink: 0,
              background: enabled ? 'var(--green-deep)' : 'var(--ink-ghost)',
              opacity: !ready || busy ? 0.5 : 1, cursor: !ready || busy ? 'default' : 'pointer',
              display: 'flex', justifyContent: enabled ? 'flex-end' : 'flex-start',
            }}
          >
            <span style={{ width: 26, height: 26, borderRadius: '50%', background: 'var(--surface)' }} />
          </button>
        </div>

        <div style={card}>
          <div style={{ fontWeight: 700 }}>Testers</div>
          <div style={{ color: 'var(--ink-muted)', fontSize: '0.85rem', margin: '4px 0 12px', lineHeight: 1.5 }}>
            These people see Forever Foray even while it's off. Add GMs here so they can practice.
          </div>
          {testers.map((t) => (
            <div key={t.uid} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '8px 0', borderTop: '1px solid var(--line)' }}>
              <div style={{ flex: 1, minWidth: 0, overflowWrap: 'anywhere', fontSize: '0.9rem' }}>
                {t.name || t.email}
                {t.name && <div style={{ color: 'var(--ink-faint)', fontSize: '0.8rem' }}>{t.email}</div>}
              </div>
              <button
                disabled={busy}
                aria-label={`Remove ${t.name || t.email}`}
                onClick={() => void save(() => deleteDoc(foreverForayTesterRef(t.uid)))}
                style={{ background: 'none', border: 'none', color: 'var(--red-deep)', cursor: 'pointer', fontFamily: 'inherit', fontSize: '0.85rem', padding: 8 }}
              >
                Remove
              </button>
            </div>
          ))}
          <form onSubmit={addTester} style={{ display: 'flex', gap: 8, marginTop: 8 }}>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Their Foray account email"
              aria-label="Tester email"
              disabled={!ready}
              style={{
                flex: 1, minWidth: 0, padding: '10px 12px', borderRadius: 8, border: '1px solid var(--line-strong)',
                background: 'var(--surface)', color: 'var(--ink)', fontFamily: 'inherit', fontSize: '1rem',
              }}
            />
            <button
              type="submit"
              disabled={!ready || busy || !email.trim()}
              style={{
                background: 'var(--marigold)', color: 'var(--ink)', border: 'none', borderRadius: 8, padding: '10px 18px',
                fontWeight: 700, fontFamily: 'inherit', cursor: 'pointer', opacity: !ready || busy || !email.trim() ? 0.5 : 1,
              }}
            >
              Add
            </button>
          </form>
        </div>

        <button
          onClick={() => navigate(FOREVER_FORAY_PATH)}
          style={{ background: 'none', border: 'none', color: 'var(--ink-muted)', textDecoration: 'underline', textUnderlineOffset: 4, cursor: 'pointer', fontFamily: 'inherit', fontSize: '0.9rem', padding: 0, marginTop: 20 }}
        >
          Open Forever Foray
        </button>
      </div>
    </div>
  )
}

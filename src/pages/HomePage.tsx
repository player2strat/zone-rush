// =============================================================================
// Foray — Home Page
// First screen after login. Navigate to create or join a game.
// =============================================================================

import { useNavigate } from 'react-router-dom'
import { signOut } from 'firebase/auth'
import { auth } from '../lib/firebase'
import { useUserRole } from '../hooks/useUserRole'
import { useForeverForay } from '../hooks/useForeverForay'
import { FOREVER_FORAY_ADMIN_PATH, FOREVER_FORAY_PATH } from '../lib/foreverForay'
import { useRunningGames } from '../hooks/useRunningGames'
import GameSummaryCard from '../components/GameSummaryCard'
import GMAlertSettings from '../components/GMAlertSettings'

// Admin-only tools. These routes are gated by AdminGuard; this list just
// surfaces them so admins don't have to type URLs.
const ADMIN_LINKS = [
  { path: '/admin/zones', label: 'Zone Manager', desc: 'Import & edit zone metadata' },
  { path: '/admin/side-quests', label: 'Side Quest Submissions', desc: 'Side quest photos from every game & partner export' },
  { path: '/admin/export', label: 'Game Reports', desc: 'Stats by tag, challenge results & submission downloads' },
  { path: '/admin/seed-maps', label: 'Seed Maps', desc: 'Seed starter maps' },
  { path: '/admin/challenges', label: 'Challenge Manager', desc: 'Edit, add, import & switch challenges on or off' },
  { path: FOREVER_FORAY_ADMIN_PATH, label: 'Forever Foray Switch', desc: 'Turn it on or off & choose testers' },
]

export default function HomePage() {
  const navigate = useNavigate()
  const user = auth.currentUser
  const { role, loading: roleLoading } = useUserRole()
  // GM/admin see the Game Master view (running games, Create + Join); only
  // admins also get Zone Builder and the admin tools. Everyone else sees the
  // Player view (Join only).
  const isGM = role === 'admin' || role === 'gm'
  const isAdmin = role === 'admin'
  const { visible: showForeverForay } = useForeverForay()
  // With games running, a smaller logo keeps Create Game on screen below the list.
  const runningGames = useRunningGames()
  const compact = isGM && runningGames.length > 0

  const handleSignOut = async () => {
    await signOut(auth)
  }

  return (
    <div style={{
      minHeight: '100vh',
      background: 'var(--paper)',
      color: 'var(--ink)',
      fontFamily: "'Helvetica Neue', Helvetica, Arial, sans-serif",
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center',
      padding: 24,
    }}>
      {/* Logo / Title */}
      <div style={{ textAlign: 'center', marginBottom: compact ? 24 : 48 }}>
        <img
          src="/brand/logo.svg"
          alt="Foray"
          style={{ width: '100%', maxWidth: compact ? 170 : 280, height: 'auto', display: 'block', margin: compact ? '0 auto 12px' : '0 auto 20px' }}
        />
        <h1 style={{
          fontSize: '1.5rem',
          fontWeight: 700,
          margin: 0,
        }}>
          {role === 'admin' ? 'Admin' : isGM ? 'Game Master' : 'Ready to explore?'}
        </h1>
        <p style={{
          color: 'var(--ink-muted)',
          fontSize: '0.9rem',
          marginTop: 8,
        }}>
          Welcome back, {user?.displayName || user?.email || 'Player'}
        </p>
      </div>

      {/* Every game this GM is running, so they can hop between them */}
      {isGM && !roleLoading && <RunningGamesList />}

      {/* Action Buttons — wait for the role so the view doesn't flash */}
      {!roleLoading && (
      <div style={{
        display: 'flex',
        flexDirection: 'column',
        gap: 16,
        width: '100%',
        maxWidth: 320,
      }}>
        {/* Create Game — GM only. Players only ever see Join Game. */}
        {isGM && (
        <button
          onClick={() => navigate('/create')}
          style={{
            background: 'rgba(var(--marigold-rgb), 0.12)',
            border: '1px solid rgba(var(--marigold-rgb), 0.3)',
            color: 'var(--marigold-deep)',
            padding: '18px 24px',
            borderRadius: 12,
            fontSize: '1.05rem',
            fontWeight: 700,
            cursor: 'pointer',
            fontFamily: 'inherit',
            transition: 'all 0.15s',
          }}
        >
          Create Game
          <span style={{
            display: 'block',
            fontSize: '0.78rem',
            fontWeight: 400,
            color: 'var(--marigold-deep)',
            marginTop: 4,
          }}>
            Set up zones, invite players
          </span>
        </button>
        )}

        {/* Zone Builder — admin only. Primary action so admins don't have to
            dig through the Admin Tools list. */}
        {isAdmin && (
        <button
          onClick={() => navigate('/admin/zone-builder')}
          style={{
            background: 'rgba(var(--pink-rgb), 0.12)',
            border: '1px solid rgba(var(--pink-rgb), 0.3)',
            color: 'var(--pink)',
            padding: '18px 24px',
            borderRadius: 12,
            fontSize: '1.05rem',
            fontWeight: 700,
            cursor: 'pointer',
            fontFamily: 'inherit',
            transition: 'all 0.15s',
          }}
        >
          Zone Builder
          <span style={{
            display: 'block',
            fontSize: '0.78rem',
            fontWeight: 400,
            color: 'var(--pink-deep)',
            marginTop: 4,
          }}>
            Draw maps & zones
          </span>
        </button>
        )}

        {/* Join Game — All players */}
        <button
          onClick={() => navigate('/join')}
          style={{
            background: 'var(--marigold)',
            border: 'none',
            color: 'var(--ink)',
            padding: '18px 24px',
            borderRadius: 12,
            fontSize: '1.05rem',
            fontWeight: 700,
            cursor: 'pointer',
            fontFamily: 'inherit',
            transition: 'all 0.15s',
          }}
        >
          Join Game
          <span style={{
            display: 'block',
            fontSize: '0.78rem',
            fontWeight: 400,
            color: 'var(--ink)',
            opacity: 0.75,
            marginTop: 4,
          }}>
            {isGM ? 'Enter a game code' : 'Enter the code from your Game Master'}
          </span>
        </button>

        {/* Forever Foray: everyone when switched on; admins and testers only when off. */}
        {showForeverForay && (
        <button
          onClick={() => navigate(FOREVER_FORAY_PATH)}
          style={{
            background: 'rgba(var(--blue-rgb), 0.12)',
            border: '1px solid rgba(var(--blue-rgb), 0.3)',
            color: 'var(--ink)',
            padding: '18px 24px',
            borderRadius: 12,
            fontSize: '1.05rem',
            fontWeight: 700,
            cursor: 'pointer',
            fontFamily: 'inherit',
          }}
        >
          Forever Foray
        </button>
        )}
      </div>
      )}

      {/* Admin tools — admins only */}
      {isAdmin && (
        <div style={{
          marginTop: 32,
          width: '100%',
          maxWidth: 320,
          // Padding and border inside the 320, so it lines up with the rest.
          boxSizing: 'border-box',
          border: '1px solid var(--line)',
          borderRadius: 12,
          padding: 16,
        }}>
          <p style={{
            fontSize: '0.7rem',
            color: 'var(--ink-muted)',
            textTransform: 'uppercase',
            letterSpacing: 1.5,
            fontWeight: 700,
            margin: '0 0 12px',
          }}>
            More Admin Tools
          </p>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {ADMIN_LINKS.map((link) => (
              <button
                key={link.path}
                onClick={() => navigate(link.path)}
                style={{
                  background: 'rgba(var(--ink-rgb), 0.02)',
                  border: '1px solid var(--line)',
                  borderRadius: 8,
                  padding: '10px 12px',
                  textAlign: 'left',
                  cursor: 'pointer',
                  fontFamily: 'inherit',
                }}
              >
                <span style={{ color: 'var(--ink-soft)', fontWeight: 600, fontSize: '0.9rem' }}>
                  {link.label}
                </span>
                <span style={{
                  display: 'block',
                  color: 'var(--ink-muted)',
                  fontSize: '0.75rem',
                  marginTop: 2,
                }}>
                  {link.desc}
                </span>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Bottom actions — secondary outlined buttons */}
      <div style={{
        marginTop: 32,
        display: 'flex',
        flexWrap: 'wrap',
        gap: 12,
        width: '100%',
        maxWidth: 320,
      }}>
        <button
          onClick={() => navigate('/profile')}
          style={secondaryButtonStyle}
        >
          My Profile
        </button>
        <button
          onClick={() => navigate('/leaderboard')}
          style={secondaryButtonStyle}
        >
          Leaderboard
        </button>
        <button
          onClick={() => navigate('/forays')}
          style={secondaryButtonStyle}
        >
          Past Forays
        </button>
        <button
          onClick={handleSignOut}
          style={secondaryButtonStyle}
        >
          Sign Out
        </button>
      </div>
    </div>
  )
}
// ---------------------------------------------------------------------------
// "Your running games": a summary card per game the GM started that hasn't
// ended (standings, time left, what's waiting), with the alert switches.
// ---------------------------------------------------------------------------
function RunningGamesList() {
  const games = useRunningGames()
  if (games.length === 0) return null

  return (
    <div style={{ width: '100%', maxWidth: 320, marginBottom: 24 }}>
      <p style={{
        fontSize: '0.7rem',
        color: 'var(--ink-muted)',
        textTransform: 'uppercase',
        letterSpacing: 1.5,
        fontWeight: 700,
        margin: '0 0 6px',
      }}>
        Your running games ({games.length})
      </p>
      <div style={{ marginBottom: 10 }}>
        <GMAlertSettings />
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        {games.map((g) => <GameSummaryCard key={g.id} game={g} />)}
      </div>
    </div>
  )
}

const secondaryButtonStyle: React.CSSProperties = {
  flex: '1 1 140px',
  background: 'none',
  border: 'none',
  color: 'var(--ink-muted)',
  padding: '12px 8px',
  fontSize: '0.9rem',
  fontWeight: 500,
  textDecoration: 'underline',
  textDecorationThickness: 1,
  textUnderlineOffset: 4,
  cursor: 'pointer',
  fontFamily: 'inherit',
}

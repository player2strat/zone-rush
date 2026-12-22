import { useEffect, useState } from 'react'
import { BrowserRouter, Routes, Route, Navigate, useNavigate } from 'react-router-dom'
import { onAuthStateChanged } from 'firebase/auth'
import type { User } from 'firebase/auth'
import { collectionGroup, collection, query, where, getDocs, getDoc } from 'firebase/firestore'
import { auth, db } from './lib/firebase'
import AuthPage from './pages/AuthPage'
import HomePage from './pages/HomePage'
import CreateGame from './pages/CreateGame'
import JoinGame from './pages/JoinGame'
import LateJoinPage from './pages/LateJoinPage'
import PastForaysPage from './pages/PastForaysPage'
import LobbyPage from './pages/LobbyPage'
import GamePage from './pages/GamePage'
import GMDashboard from './pages/GMDashboard'
import ZoneManager from './pages/ZoneManager'
import ZoneBuilder from './pages/ZoneBuilder'
import ExportPage from './pages/ExportPage'
import ImportChallengesPage from './pages/ImportChallengesPage'
import ChallengeManagerPage from './pages/ChallengeManagerPage'
import ResultsPage from './pages/ResultsPage.tsx'
import GameRouteGuard from './components/GameRouteGuard'
import AdminGuard from './components/AdminGuard'
import RunningGamesProvider from './components/RunningGamesProvider'
import SeedMaps from './pages/SeedMaps'
import SideQuestExplorer from './pages/SideQuestExplorer'
import ProfilePage from './pages/ProfilePage'
import LeaderboardPage from './pages/LeaderboardPage'
import ForeverForayGuard from './components/ForeverForayGuard'
import ForeverForayPage from './pages/ForeverForayPage'
import ForeverForayAdminPage from './pages/ForeverForayAdminPage'
import { FOREVER_FORAY_ADMIN_PATH, FOREVER_FORAY_PATH } from './lib/foreverForay'

// ---------------------------------------------------------------------------
// Checks Firestore for an active game this user is playing in.
// Returns the redirect path if found, null otherwise.
// ---------------------------------------------------------------------------
async function findActiveGameForUser(uid: string): Promise<string | null> {
  try {
    // A GM running any game stays on the home screen, which lists every game
    // they're running (GMs often run several at once).
    const gamesRef = collection(db, 'games')
    const gmQuery = query(gamesRef, where('created_by', '==', uid), where('status', 'in', ['lobby', 'active', 'strategy', 'paused']))
    const gmSnap = await getDocs(gmQuery)
    if (!gmSnap.empty) return null

    // Check if user is a player on a team in an active game
    // collectionGroup lets us query ALL 'teams' subcollections across all games
    const teamsQuery = query(
      collectionGroup(db, 'teams'),
      where('members', 'array-contains', uid)
    )
    const teamsSnap = await getDocs(teamsQuery)

    for (const teamDoc of teamsSnap.docs) {
      // teamDoc.ref.parent.parent is the game document
      const gameRef = teamDoc.ref.parent.parent
      if (!gameRef) continue

      // A game we're not on the roster of can't be read — skip it.
      const gameSnap = await getDoc(gameRef).catch(() => null)
      if (!gameSnap?.exists()) continue

      const status = gameSnap.data().status
      if (status === 'active' || status === 'strategy' || status === 'paused') {
        return `/game/${gameRef.id}`
      }
      if (status === 'lobby') {
        return `/lobby/${gameRef.id}`
      }
    }

    return null
  } catch (err) {
    // If the query fails (e.g. missing index), just send them home
    console.warn('Active game lookup failed:', err)
    return null
  }
}

// ---------------------------------------------------------------------------
// Runs once on mount — if a player has an active game, redirects them there.
// Shown on the home route only so it doesn't interrupt mid-game navigation.
// ---------------------------------------------------------------------------
function ActiveGameRedirect({ uid }: { uid: string }) {
  const navigate = useNavigate()

  useEffect(() => {
    let cancelled = false
    findActiveGameForUser(uid).then((path) => {
      if (path && !cancelled) navigate(path, { replace: true })
    })
    return () => { cancelled = true }
  }, [uid, navigate])

  return null
}

export default function App() {
  const [user, setUser] = useState<User | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser)
      setLoading(false)
    })
    return unsubscribe
  }, [])

  if (loading) {
    return (
      <div style={{
        minHeight: '100vh',
        background: 'var(--paper)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
      }}>
        <div style={{ color: 'var(--ink-ghost)', fontSize: '0.85rem' }}>Loading...</div>
      </div>
    )
  }

  if (!user) return <AuthPage />

  return (
    <BrowserRouter>
      {/*
        ActiveGameRedirect only runs on the home route ("/").
        It checks Firestore once and silently redirects if an active game is found.
        Players who closed the browser mid-game land back where they left off.
        RunningGamesProvider keeps a GM's running games (and their timers) live
        on every screen.
      */}
      <RunningGamesProvider uid={user.uid}>
      <Routes>
        <Route path="/" element={
          <>
            <ActiveGameRedirect uid={user.uid} />
            <HomePage />
          </>
        } />
        {/* Only GMs/admins can create games; players are sent home. Every
            /admin page below is admins only. */}
        <Route path="/create" element={<AdminGuard allowGm><CreateGame /></AdminGuard>} />
        <Route path="/join" element={<JoinGame />} />
        {/* Player asking to join a game that already started; GM approves from the dashboard. */}
        <Route path="/late-join/:gameId" element={<LateJoinPage />} />
        <Route path="/forays" element={<PastForaysPage />} />
        <Route path="/profile" element={<ProfilePage />} />
        <Route path="/profile/:uid" element={<ProfilePage />} />
        <Route path="/leaderboard" element={<LeaderboardPage />} />
<Route
          path="/lobby/:gameId"
          element={
            <GameRouteGuard expectedPathPrefix="/lobby">
              <LobbyPage />
            </GameRouteGuard>
          }
        />
        <Route
          path="/game/:gameId"
          element={
            <GameRouteGuard expectedPathPrefix="/game">
              <GamePage />
            </GameRouteGuard>
          }
        />
        <Route
          path="/gm/:gameId"
          element={
            <GameRouteGuard expectedPathPrefix="/gm">
              <GMDashboard />
            </GameRouteGuard>
          }
        />
        {/* Old Seed Challenges page: replaced by the Challenge Manager. */}
        <Route path="/admin/seed" element={<Navigate to="/admin/challenges" replace />} />
        <Route path="/admin/zones" element={<AdminGuard><ZoneManager /></AdminGuard>} />
        <Route path="/admin/zone-builder" element={<AdminGuard><ZoneBuilder /></AdminGuard>} />
        <Route path="/admin/seed-maps" element={<AdminGuard><SeedMaps /></AdminGuard>} />
        <Route path="/admin/side-quests" element={<AdminGuard><SideQuestExplorer /></AdminGuard>} />
        {/* Read-only: download a game's submissions as a CSV or a zip with media. */}
        <Route path="/admin/export" element={<AdminGuard><ExportPage /></AdminGuard>} />
        <Route path="/admin/import-challenges" element={<AdminGuard><ImportChallengesPage /></AdminGuard>} />
        <Route path="/admin/challenges" element={<AdminGuard><ChallengeManagerPage /></AdminGuard>} />
        {/* Launch-weekend mode. Hidden unless the switch is on (admins and testers always get in). */}
        <Route path={FOREVER_FORAY_PATH} element={<ForeverForayGuard><ForeverForayPage /></ForeverForayGuard>} />
        <Route path={FOREVER_FORAY_ADMIN_PATH} element={<AdminGuard><ForeverForayAdminPage /></AdminGuard>} />
        <Route path="/results/:gameId" element={<ResultsPage />} />
        <Route path="*" element={<Navigate to="/" />} />
      </Routes>
      </RunningGamesProvider>
    </BrowserRouter>
  )
}
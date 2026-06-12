import { useState } from 'react'
import { Navigate } from 'react-router-dom'
import { useAuth } from '../auth/AuthContext'
import { HOME_BY_ROLE } from '../auth/roles'
import { ADMIN_USERNAME } from '../auth/adminAccount'
import { isFirebaseConfigured } from '../firebase/config'
import { Logo } from '../components/Logo'

/**
 * Sign-in screen for all portal users.
 *
 * - Admin signs in with the static username/password.
 * - Teachers and students sign in with their school ID and password.
 */
export function Login() {
  const { firebaseUser, role, loginAsAdmin, signIn, loading } = useAuth()
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [err, setErr] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  if (!loading && firebaseUser && role) {
    return <Navigate to={HOME_BY_ROLE[role]} replace />
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setErr(null)
    setBusy(true)
    try {
      if (username.trim().toLowerCase() === ADMIN_USERNAME.toLowerCase()) {
        await loginAsAdmin(username.trim(), password)
      } else {
        await signIn(username.trim(), password)
      }
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Authentication failed')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="auth-screen">
      <div className="auth-shell">
        <aside className="auth-hero">
          <Logo variant="dark" height={132} className="auth-hero-logo" />
          <h2 className="auth-hero-title">Welcome to your hybrid campus</h2>
          <p className="auth-hero-text">
            One portal for online lectures, face-to-face classes, and everything
            in between — attendance, grades, schedules, and announcements.
          </p>
          <ul className="auth-hero-list">
            <li>🎓 Students — subjects, schedules &amp; grades</li>
            <li>👩‍🏫 Teachers — attendance, assignments &amp; grading</li>
            <li>🛠️ Admin — full school setup &amp; reports</li>
          </ul>
        </aside>

        <div className="auth-panel">
          <div className="auth-panel-head">
            <h1 className="auth-title">Sign in</h1>
            <p className="auth-sub">Access your Transform Academy dashboard.</p>
          </div>

          {!isFirebaseConfigured && (
            <p className="form-error">
              Firebase is not configured. Add your keys to <code>.env.local</code>.
            </p>
          )}

          <form onSubmit={handleSubmit} className="auth-form">
            <label className="field">
              <span className="field-label">School ID or administrator username</span>
              <input
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder={`${ADMIN_USERNAME} or your student/teacher ID`}
                autoComplete="username"
                required
              />
            </label>

            <label className="field">
              <span className="field-label">Password</span>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete="current-password"
                required
              />
            </label>

            <p className="field-help">
              Students and teachers log in with their school ID and password = last name + birthdate.
              Example: <strong>Pogado061126</strong>
            </p>

            {err && <p className="form-error">{err}</p>}

            <button className="btn btn-primary btn-block" disabled={busy}>
              {busy ? 'Please wait…' : 'Sign in'}
            </button>
          </form>
        </div>
      </div>
    </div>
  )
}

import { useState } from 'react'
import { Navigate, useNavigate } from 'react-router-dom'
import { useAuth } from '../auth/AuthContext.jsx'
import { useSearchParams } from 'react-router-dom'

const GOOGLE_LOGO =
  'https://www.gstatic.com/firebasejs/ui/2.0.0/images/auth/google.svg'

export default function Login() {
  const { user, login, loginWithEmail } = useAuth()
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [remember, setRemember] = useState(true)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  if (user) return <Navigate to={params.get('next') || '/'} replace />

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      await loginWithEmail(email, password)
    } catch (err) {
      setError(getAuthMessage(err))
    } finally {
      setLoading(false)
    }
  }

  const handleGoogle = async () => {
    setError('')
    try {
      await login()
    } catch (err) {
      setError(getAuthMessage(err))
    }
  }

  return (
    <div className="auth-body">
      <div className="auth-panel">
        {/* Left marketing side */}
        <div className="auth-brand-side">
          <div className="auth-orb" style={{ top: 0, right: 0, width: 384, height: 384, background: 'rgba(255,255,255,0.1)', transform: 'translate(33%, -50%)' }} />
          <div className="auth-orb" style={{ bottom: 0, left: 0, width: 320, height: 320, background: 'rgba(255,255,255,0.2)', transform: 'translate(-25%, 33%)' }} />

          <div className="banner">
            <span className="material-symbols-outlined" style={{ fontVariationSettings: "'FILL' 1" }}>storefront</span>
            LocalAI Agent
          </div>

          <div style={{ zIndex: 1 }}>
            <h1 className="auth-hero">Empower your local business with AI.</h1>
            <div className="auth-features">
              <div className="auth-feature">
                <div className="icon-box">
                  <span className="material-symbols-outlined" style={{ fontVariationSettings: "'FILL' 1" }}>smart_toy</span>
                </div>
                <div>
                  <h3>AI-Powered Insights</h3>
                  <p>Automate your marketing strategies with cutting-edge artificial intelligence tailored for your specific neighborhood.</p>
                </div>
              </div>
              <div className="auth-feature">
                <div className="icon-box">
                  <span className="material-symbols-outlined" style={{ fontVariationSettings: "'FILL' 1" }}>devices</span>
                </div>
                <div>
                  <h3>Multi-Platform Sync</h3>
                  <p>Manage Google, WhatsApp, Email, and Social from a single, unified command center.</p>
                </div>
              </div>
              <div className="auth-feature">
                <div className="icon-box">
                  <span className="material-symbols-outlined" style={{ fontVariationSettings: "'FILL' 1" }}>trending_up</span>
                </div>
                <div>
                  <h3>Guaranteed Growth</h3>
                  <p>Watch your foot traffic and online engagement soar with data-driven local SEO campaigns.</p>
                </div>
              </div>
            </div>
          </div>

          <div className="auth-footer">© 2024 LocalAI Agent. All rights reserved.</div>
        </div>

        {/* Right form side */}
        <div className="auth-form-side">
          <div className="auth-card">
            <div className="auth-logo-row">
              <span className="material-symbols-outlined" style={{ fontVariationSettings: "'FILL' 1" }}>storefront</span>
              LocalAI Agent
            </div>

            <div className="auth-cta">
              <h2>Welcome back</h2>
              <p>Log in to manage your local campaigns.</p>
            </div>

            {error && <div className="auth-error">{error}</div>}

            <form onSubmit={handleSubmit}>
              <div className="auth-field">
                <label htmlFor="email">Email</label>
                <div className="auth-input-wrap">
                  <span className="material-symbols-outlined">mail</span>
                  <input
                    className="auth-input"
                    id="email"
                    type="email"
                    placeholder="name@company.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                  />
                </div>
              </div>

              <div className="auth-field">
                <label htmlFor="password">Password</label>
                <div className="auth-input-wrap">
                  <span className="material-symbols-outlined">lock</span>
                  <input
                    className="auth-input"
                    id="password"
                    type={showPassword ? 'text' : 'password'}
                    placeholder="••••••••"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                  />
                  <button type="button" className="auth-input-icon-right" onClick={() => setShowPassword(!showPassword)}>
                    <span className="material-symbols-outlined" style={{ fontSize: 20 }}>{showPassword ? 'visibility' : 'visibility_off'}</span>
                  </button>
                </div>
              </div>

              <div className="auth-row-between">
                <label className="auth-check">
                  <input type="checkbox" checked={remember} onChange={(e) => setRemember(e.target.checked)} />
                  Remember me
                </label>
                <span className="auth-link">Forgot password?</span>
              </div>

              <button className="auth-btn-primary" type="submit" disabled={loading}>
                {loading ? 'Logging in...' : 'Login'}
              </button>
            </form>

            <div className="auth-divider">
              <span>Or continue with</span>
            </div>

            <button className="auth-oauth-btn" type="button" onClick={handleGoogle} style={{ width: '100%' }}>
              <img src={GOOGLE_LOGO} alt="Google logo" />
              Google
            </button>

            <div className="auth-switch">
              Don't have an account?{' '}
              <span className="auth-link" onClick={() => navigate('/signup')}>Sign up</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

function getAuthMessage(err) {
  const code = err?.code || ''
  const map = {
    'auth/user-not-found': 'No account found with this email.',
    'auth/wrong-password': 'Incorrect password. Please try again.',
    'auth/invalid-email': 'Please enter a valid email address.',
    'auth/invalid-credential': 'Invalid email or password.',
    'auth/too-many-requests': 'Too many attempts. Please try again later.',
    'auth/popup-closed-by-user': 'Sign-in popup was closed before completing.',
    'auth/network-request-failed': 'Network error. Check your connection.',
  }
  return map[code] || (err?.message || 'Something went wrong. Please try again.')
}
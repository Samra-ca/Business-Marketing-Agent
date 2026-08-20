import { useState } from 'react'
import { Navigate, useNavigate } from 'react-router-dom'
import { useAuth } from '../auth/AuthContext.jsx'

const GOOGLE_LOGO = 'https://www.gstatic.com/firebasejs/ui/2.0.0/images/auth/google.svg'

const BUSINESS_OPTIONS = [
  { value: '', label: 'Select your industry' },
  { value: 'restaurant', label: 'Restaurant' },
  { value: 'gym', label: 'Gym / Fitness' },
  { value: 'shop', label: 'Retail' },
  { value: 'clinic', label: 'Clinic / Healthcare' },
]

export default function Signup() {
  const { user, signup, login } = useAuth()
  const navigate = useNavigate()
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [businessType, setBusinessType] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [agreed, setAgreed] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [loading, setLoading] = useState(false)

  if (user) return <Navigate to="/" replace />

  const strength = getStrength(password)

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setSuccess('')
    if (password.length < 8) {
      setError('Password must be at least 8 characters.')
      return
    }
    if (!agreed) {
      setError('Please agree to the Terms of Service and Privacy Policy.')
      return
    }
    setLoading(true)
    try {
      await signup({ name, email, password, business_type: businessType })
      setSuccess('Account created! Taking you to your dashboard...')
    } catch (err) {
      setError(getAuthMessage(err))
    } finally {
      setLoading(false)
    }
  }

  const handleGoogle = async () => {
    setError('')
    setSuccess('')
    try {
      await login()
      setSuccess('Signed in with Google!')
    } catch (err) {
      setError(getAuthMessage(err))
    }
  }

  return (
    <div className="auth-body">
      <div className="auth-panel">
        {/* Left marketing side */}
        <div className="auth-brand-side" style={{ width: '41.6%' }}>
          <div className="auth-orb" style={{ top: -20, right: -40, width: 384, height: 384, background: 'rgba(255,255,255,0.1)', mixBlendMode: 'screen' }} />
          <div className="auth-orb" style={{ bottom: 40, left: 40, width: 288, height: 288, background: 'rgba(253,100,131,0.3)', mixBlendMode: 'screen' }} />

          <div className="banner">
            <span className="material-symbols-outlined" style={{ fontVariationSettings: "'FILL' 1" }}>robot_2</span>
            LocalAI Agent
          </div>

          <div style={{ zIndex: 1, flexGrow: 1, display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
            <h1 className="auth-hero" style={{ marginTop: 48 }}>Supercharge your local growth.</h1>

            <div className="auth-features">
              <div className="auth-feature">
                <div className="icon-box">
                  <span className="material-symbols-outlined">calendar_month</span>
                </div>
                <div>
                  <h3 style={{ fontSize: 18 }}>Quick Scheduling</h3>
                  <p>Automate bookings and never miss an appointment with AI-driven calendar management.</p>
                </div>
              </div>
              <div className="auth-feature">
                <div className="icon-box">
                  <span className="material-symbols-outlined">sentiment_satisfied</span>
                </div>
                <div>
                  <h3 style={{ fontSize: 18 }}>Sentiment Analysis</h3>
                  <p>Understand your customers instantly. We analyze reviews to give you actionable insights.</p>
                </div>
              </div>
              <div className="auth-feature">
                <div className="icon-box">
                  <span className="material-symbols-outlined">trending_up</span>
                </div>
                <div>
                  <h3 style={{ fontSize: 18 }}>Growth Tracking</h3>
                  <p>Monitor foot traffic and revenue trends with real-time, easy-to-read dashboards.</p>
                </div>
              </div>
            </div>
          </div>

          <div className="auth-footer">© 2024 LocalAI Agent. All rights reserved.</div>
        </div>

        {/* Right form side */}
        <div className="auth-form-side" style={{ width: '58.4%' }}>
          <div style={{ width: '100%', maxWidth: 480 }}>
            <div className="auth-cta" style={{ textAlign: 'left' }}>
              <h2>Get Started</h2>
              <p>Create your account to unlock AI-powered insights.</p>
            </div>

            {error && <div className="auth-error">{error}</div>}
            {success && <div className="auth-success">{success}</div>}

            <div className="auth-oauth-row">
              <button className="auth-oauth-btn" type="button" onClick={handleGoogle}>
                <img src={GOOGLE_LOGO} alt="Google Logo" />
                Google
              </button>
            </div>

            <div className="auth-divider">
              <span>or sign up with email</span>
            </div>

            <form onSubmit={handleSubmit}>
              <div className="auth-field">
                <label htmlFor="fullName">Full Name</label>
                <div className="auth-input-wrap">
                  <input
                    className="auth-input"
                    id="fullName"
                    type="text"
                    placeholder="Jane Doe"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    style={{ paddingLeft: 12 }}
                    required
                  />
                </div>
              </div>

              <div className="auth-field">
                <label htmlFor="email">Business Email</label>
                <div className="auth-input-wrap">
                  <span className="material-symbols-outlined">mail</span>
                  <input
                    className="auth-input"
                    id="email"
                    type="email"
                    placeholder="jane@localbusiness.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                  />
                </div>
              </div>

              <div className="auth-field">
                <label htmlFor="businessType">Business Type</label>
                <div className="auth-select-wrap">
                  <select
                    className="auth-select"
                    id="businessType"
                    value={businessType}
                    onChange={(e) => setBusinessType(e.target.value)}
                    required
                  >
                    {BUSINESS_OPTIONS.map((o) => (
                      <option key={o.value} value={o.value} disabled={!o.value}>{o.label}</option>
                    ))}
                  </select>
                  <span className="material-symbols-outlined">expand_more</span>
                </div>
              </div>

              <div className="auth-field">
                <label htmlFor="password">Password</label>
                <div className="auth-input-wrap">
                  <input
                    className="auth-input"
                    id="password"
                    type={showPassword ? 'text' : 'password'}
                    placeholder="••••••••"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    style={{ paddingLeft: 12 }}
                    required
                  />
                  <button type="button" className="auth-input-icon-right" onClick={() => setShowPassword(!showPassword)}>
                    <span className="material-symbols-outlined" style={{ fontSize: 20 }}>{showPassword ? 'visibility' : 'visibility_off'}</span>
                  </button>
                </div>
                <div className="auth-strength">
                  <div className={`auth-strength-bar ${strength >= 1 ? 'w1' : ''}`} />
                  <div className={`auth-strength-bar ${strength >= 2 ? 'w2' : ''}`} />
                  <div className={`auth-strength-bar ${strength >= 3 ? 'w3' : ''}`} />
                  <div className={`auth-strength-bar ${strength >= 4 ? 'w4' : ''}`} />
                </div>
                <span className="auth-hint">Must be at least 8 characters.</span>
              </div>

              <div style={{ display: 'flex', alignItems: 'flex-start', gap: 12, margin: '16px 0' }}>
                <input
                  type="checkbox"
                  id="terms"
                  checked={agreed}
                  onChange={(e) => setAgreed(e.target.checked)}
                  style={{ width: 16, height: 16, marginTop: 2, accentColor: '#4d41df', cursor: 'pointer' }}
                />
                <label htmlFor="terms" style={{ fontSize: 14, color: '#464555' }}>
                  I agree to the <span className="auth-link">Terms of Service</span> and <span className="auth-link">Privacy Policy</span>.
                </label>
              </div>

              <button className="auth-btn-primary-sm" type="submit" disabled={loading}>
                {loading ? 'Creating account...' : 'Create Account'}
              </button>
            </form>

            <div className="auth-switch">
              Already have an account?{' '}
              <span className="auth-link" onClick={() => navigate('/login')}>Log in</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

function getStrength(pw) {
  if (!pw) return 0
  let score = pw.length >= 8 ? 1 : 0
  if (pw.length > 4) score = Math.min(score + 1, 2)
  if (/[A-Z]/.test(pw) && /[0-9]/.test(pw)) score = Math.max(score, 3)
  if (pw.length >= 10 && /[A-Z]/.test(pw) && /[0-9]/.test(pw) && /[^A-Za-z0-9]/.test(pw)) score = 4
  return score
}

function getAuthMessage(err) {
  const code = err?.code || ''
  const map = {
    'auth/email-already-in-use': 'This email is already registered. Try logging in instead.',
    'auth/invalid-email': 'Please enter a valid email address.',
    'auth/weak-password': 'Password should be at least 6 characters.',
    'auth/network-request-failed': 'Network error. Check your connection.',
    'auth/popup-closed-by-user': 'Sign-in popup was closed before completing.',
  }
  return map[code] || (err?.message || 'Something went wrong. Please try again.')
}
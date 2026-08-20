import { Navigate, Outlet, useLocation, useNavigate } from 'react-router-dom'
import Icon from './Icon.jsx'
import { useAuth } from '../auth/AuthContext.jsx'
import { applyAccent } from '../theme.js'
import { api } from '../api.js'
import { useEffect, useState } from 'react'

const NAV = [
  { key: 'dashboard', label: 'Dashboard', path: '/', icon: 'dashboard' },
  { key: 'create', label: 'Create', path: '/create', icon: 'add_circle' },
  { key: 'social', label: 'Social', path: '/social', icon: 'share' },
  { key: 'email', label: 'Email', path: '/email', icon: 'mail' },
  { key: 'whatsapp', label: 'WhatsApp', path: '/whatsapp', icon: 'chat' },
  { key: 'google', label: 'Google', path: '/google', icon: 'search' },
  { key: 'analytics', label: 'Analytics', path: '/analytics', icon: 'bar_chart' },
  { key: 'history', label: 'History', path: '/history', icon: 'history' },
  { key: 'settings', label: 'Settings', path: '/settings', icon: 'settings' },
]

const PAGE_TITLES = {
  '/': 'LocalAI Agent',
  '/create': 'Campaign Creator',
  '/social': 'LocalAI Agent',
  '/email': 'LocalAI Agent',
  '/whatsapp': 'LocalAI Agent',
  '/google': 'LocalAI Agent',
  '/analytics': 'LocalAI Agent',
  '/history': 'LocalAI Agent',
  '/settings': 'LocalAI Agent',
}

const HELP_HELP = [
  {
    title: 'Dashboard',
    desc: 'See a snapshot of your campaigns, reach, engagement and recent activity in one place. Quick actions jump straight to creating content or analytics.',
  },
  {
    title: 'Create',
    desc: 'Build a new campaign from a prompt. Pick your business type, campaign goal and platform, then get AI-drafted content for every channel.',
  },
  {
    title: 'Social',
    desc: 'Write or AI-generate Facebook & Instagram posts, attach media, pick hashtags, and preview how the feed will look before you schedule.',
  },
  {
    title: 'Email',
    desc: 'Compose newsletters and offers with a live subject/body preview. Save templates and send campaigns to your recipients.',
  },
  {
    title: 'WhatsApp',
    desc: 'Send personalized broadcast messages, use quick variables and emojis, and preview the chat bubble before sending.',
  },
  {
    title: 'Google Business',
    desc: 'Create updates for your Google Business profile so customers find you on Search and Maps.',
  },
  {
    title: 'Analytics',
    desc: 'Track reach, engagement and conversions with trend charts, and tap "Recommendations" for next best actions.',
  },
  {
    title: 'History',
    desc: 'Review every campaign ever created, filter by platform/status/date, duplicate or re-run them.',
  },
  {
    title: 'Settings',
    desc: 'Manage your business profile, theme accent color & font size, AI tone, platform connections, data backup and password.',
  },
]

export default function Layout() {
  const { user, logout } = useAuth()
  const { pathname } = useLocation()
  const navigate = useNavigate()
  const [businessLogo, setBusinessLogo] = useState('')
  const [businessName, setBusinessName] = useState('Demo Business')
  const [showSwitcher, setShowSwitcher] = useState(false)
  const [showHelp, setShowHelp] = useState(false)
  const [businessTypes, setBusinessTypes] = useState([])
  const [businessType, setBusinessTypeId] = useState('restaurant')

  useEffect(() => {
    applyAccent(
      localStorage.getItem('ai_agent_accent') || '#4d41df',
      localStorage.getItem('ai_agent_font') || '14px',
    )
    api.settings
      .get()
      .then((s) => {
        const accent = s?.appearance?.accent
        const size = s?.appearance?.font_size
        if (accent) {
          applyAccent(accent, size)
          localStorage.setItem('ai_agent_accent', accent)
          localStorage.setItem('ai_agent_font', size || '14px')
        }
        if (s?.logo) setBusinessLogo(s.logo)
        if (s?.business_name) setBusinessName(s.business_name)
        if (s?.business_type) setBusinessTypeId(s.business_type)
      })
      .catch(() => {})
    api.settings
      .meta()
      .then((m) => setBusinessTypes(Object.entries(m?.business_types || {}).map(([value, t]) => ({ ...t, value }))))
      .catch(() => {})
  }, [])

  const switchBusiness = async (value) => {
    const bt = businessTypes.find((b) => b.value === value)
    const name = bt ? bt.name || 'Demo Business' : businessName
    setBusinessTypeId(value)
    setBusinessName(name)
    setShowSwitcher(false)
    try {
      await api.settings.update({ business_type: value, business_name: name })
      alert(`Switched to ${name}.`)
    } catch (e) {
      alert(e?.message || 'Failed to switch business')
    }
  }

  if (!user) return <Navigate to="/login" replace />

  return (
    <div className="app-shell page-body">
      {/* SideNavBar */}
      <aside className="sidebar">
        <div className="sidebar-logo">{businessLogo ? <img src={businessLogo} alt="logo" style={{ width: 28, height: 28, borderRadius: 8, objectFit: 'cover' }} /> : 'LA'}</div>
        <div className="nav-list">
          {NAV.map((item) => (
            <a
              key={item.key}
              className={`nav-item ${pathname === item.path ? 'active' : ''}`}
              onClick={() => navigate(item.path)}
              title={item.label}
            >
              <Icon name={item.icon} size={24} filled={pathname === item.path} />
              <span className="nav-label">{item.label}</span>
            </a>
          ))}
        </div>
        <div className="sidebar-footer">
          <div className="topbar-avatar" style={{ width: 40, height: 40 }} onClick={logout} title="Logout">
            {user?.picture ? <img src={user.picture} alt="" /> : (user?.name || 'U').charAt(0)}
          </div>
        </div>
      </aside>

      {/* TopNavBar */}
      <header className="topbar">
        <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
          <h1 className="topbar-title">{PAGE_TITLES[pathname] || 'LocalAI Agent'}</h1>
        </div>

        <div className="search-box">
          <span className="material-symbols-outlined">search</span>
          <input placeholder="Search campaigns, insights..." />
        </div>

        <div className="topbar-actions">
          <div className="topbar-icon-group">
            <button className="icon-btn" title="Notifications">
              <Icon name="notifications" size={22} />
            </button>
            <button className="icon-btn" title="Help" onClick={() => setShowHelp(true)}>
              <Icon name="help" size={22} />
            </button>
          </div>
          <div className="topbar-business">
            <button className="btn-link" onClick={() => setShowSwitcher((v) => !v)}>
              {businessLogo && <img src={businessLogo} alt="" style={{ width: 22, height: 22, borderRadius: 6, objectFit: 'cover', verticalAlign: 'middle', marginRight: 6 }} />}
              {businessName} ▾
            </button>
            <button className="btn btn-primary btn-glow" onClick={() => navigate('/create')}>
              <Icon name="add" size={18} /> New Campaign
            </button>
            <div className="topbar-avatar" onClick={logout} title="Logout">
              {user?.picture ? <img src={user.picture} alt="" /> : (user?.name || 'U').charAt(0)}
            </div>
          </div>
        </div>

        {showSwitcher && (
          <>
            <div style={{ position: 'fixed', inset: 0, zIndex: 40 }} onClick={() => setShowSwitcher(false)} />
            <div
              style={{
                position: 'absolute',
                top: 72,
                right: 24,
                zIndex: 50,
                width: 320,
                background: 'var(--surface)',
                border: '1px solid var(--outline-variant)',
                borderRadius: 16,
                boxShadow: 'var(--shadow-lg, 0 12px 32px rgba(0,0,0,0.16))',
                padding: 8,
              }}
            >
              <div style={{ padding: '10px 14px' }}>
                <div style={{ fontWeight: 700, fontSize: 14 }}>Business Switcher</div>
                <p className="muted" style={{ margin: '2px 0 0', fontSize: 12 }}>Choose the business style you are marketing for.</p>
              </div>
              {businessTypes.map((bt) => (
                <button
                  key={bt.value}
                  onClick={() => switchBusiness(bt.value)}
                  style={{
                    width: '100%',
                    display: 'flex',
                    alignItems: 'center',
                    gap: 12,
                    padding: '10px 14px',
                    borderRadius: 12,
                    border: 'none',
                    background: businessType === bt.value ? 'var(--surface-container-high)' : 'transparent',
                    cursor: 'pointer',
                    fontFamily: 'inherit',
                    textAlign: 'left',
                  }}
                  onMouseEnter={(e) => (e.currentTarget.style.background = 'var(--surface-container)')}
                  onMouseLeave={(e) => (e.currentTarget.style.background = businessType === bt.value ? 'var(--surface-container-high)' : 'transparent')}
                >
                  <span style={{ fontSize: 22 }}>{bt.icon || '🏬'}</span>
                  <span style={{ flex: 1 }}>
                    <span style={{ display: 'block', fontWeight: 600, fontSize: 14, color: 'var(--on-surface)' }}>{bt.name}</span>
                    <span style={{ display: 'block', fontSize: 12, color: 'var(--on-surface-variant)' }}>{bt.content_themes?.slice(0, 3).join(' · ') || ''}</span>
                  </span>
                  {businessType === bt.value && <Icon name="check" size={18} style={{ color: 'var(--primary)' }} />}
                </button>
              ))}
              <div style={{ padding: '8px 14px', borderTop: '1px solid var(--surface-variant)' }}>
                <button className="btn-link" onClick={() => { setShowSwitcher(false); navigate('/settings') }}>Edit business profile</button>
              </div>
            </div>
          </>
        )}
      </header>

      {/* Help Modal */}
      {showHelp && (
        <div style={{ position: 'fixed', inset: 0, zIndex: 100, display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'rgba(0,0,0,0.45)', padding: 20 }} onClick={() => setShowHelp(false)}>
          <div
            style={{ background: 'var(--surface)', borderRadius: 20, boxShadow: 'var(--shadow-lg, 0 20px 60px rgba(0,0,0,0.3))', width: '100%', maxWidth: 640, maxHeight: '85vh', overflow: 'auto', padding: 24 }}
            onClick={(e) => e.stopPropagation()}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
              <h2 style={{ margin: 0, fontSize: 20, fontWeight: 700, display: 'flex', alignItems: 'center', gap: 10 }}>
                <Icon name="help" size={22} style={{ color: 'var(--primary)' }} /> How LocalAI Works
              </h2>
              <button className="icon-btn" onClick={() => setShowHelp(false)} title="Close">
                <Icon name="close" size={22} />
              </button>
            </div>
            <p className="muted" style={{ fontSize: 14, margin: '0 0 16px' }}>
              Bohat assaan hai — har page par AI aapka kaam asaan karta hai. Har section ka kya kaam hai, yeh raha:
            </p>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              {HELP_HELP.map((h) => (
                <div key={h.title} style={{ display: 'flex', gap: 12 }}>
                  <span style={{ flex: 'none', width: 28, height: 28, borderRadius: '50%', background: 'var(--primary-fixed)', color: 'var(--primary)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 700, fontSize: 13 }}>
                    {h.title.charAt(0)}
                  </span>
                  <div>
                    <div style={{ fontWeight: 700, fontSize: 14, marginBottom: 2 }}>{h.title}</div>
                    <p style={{ margin: 0, fontSize: 13, lineHeight: 1.5, color: 'var(--on-surface-variant)' }}>{h.desc}</p>
                  </div>
                </div>
              ))}
            </div>
            <div style={{ marginTop: 20, paddingTop: 16, borderTop: '1px solid var(--surface-variant)', display: 'flex', justifyContent: 'flex-end' }}>
              <button className="btn btn-primary" onClick={() => setShowHelp(false)}>Got it</button>
            </div>
          </div>
        </div>
      )}

      {/* Main Content Area */}
      <main className="main-area">
        <div className="main-inner">
          <Outlet />
        </div>
      </main>
    </div>
  )
}
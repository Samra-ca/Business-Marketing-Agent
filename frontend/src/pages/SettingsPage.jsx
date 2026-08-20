import { useEffect, useRef, useState } from 'react'
import { api } from '../api.js'
import Icon from '../components/Icon.jsx'
import { useAuth } from '../auth/AuthContext.jsx'
import { applyAccent } from '../theme.js'

const NAV_ITEMS = [
  { key: 'business', label: 'Business Profile', icon: 'storefront' },
  { key: 'appearance', label: 'Appearance', icon: 'palette' },
  { key: 'ai', label: 'AI Settings', icon: 'smartToy' },
  { key: 'platforms', label: 'Platform Settings', icon: 'hub' },
  { key: 'data', label: 'Data Management', icon: 'database' },
  { key: 'security', label: 'Security', icon: 'security' },
]

const EMPTY_FORM = { business_name: '', email: '', address: '', description: '' }

function Toggle({ on, color }) {
  return (
    <div
      onClick={(e) => e.stopPropagation()}
      style={{
        width: 48,
        height: 26,
        borderRadius: 999,
        background: on ? color : 'var(--surface-variant)',
        position: 'relative',
        cursor: 'pointer',
        transition: 'background 0.2s',
        flex: 'none',
      }}
    >
      <div
        style={{
          position: 'absolute',
          top: 3,
          left: on ? 26 : 4,
          width: 20,
          height: 20,
          borderRadius: '50%',
          background: on ? '#ffffff' : 'var(--outline)',
          boxShadow: '0 1px 3px rgba(0,0,0,0.2)',
          transition: 'left 0.2s',
        }}
      />
    </div>
  )
}

function PlatformCard({ title, subtitle, description, actionLabel, color, icon, enabled, onToggle, onAction }) {
  return (
    <div className="glass-panel" style={{ padding: 24, borderTop: `2px solid ${color}` }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
        <div className="row" style={{ gap: 12 }}>
          <div style={{ width: 40, height: 40, borderRadius: '50%', background: `color-mix(in srgb, ${color} 10%, transparent)`, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <Icon name={icon} size={22} style={{ color }} />
          </div>
          <div>
            <h3 style={{ margin: 0, fontSize: 16, fontWeight: 700, color: 'var(--on-surface)' }}>{title}</h3>
            <p style={{ margin: 0, fontSize: 12, fontWeight: 600, color: 'var(--on-surface-variant)' }}>{subtitle}</p>
          </div>
        </div>
        <div onClick={onToggle} style={{ cursor: 'pointer' }}>
          <Toggle on={enabled} color={color} />
        </div>
      </div>
      <p style={{ margin: '0 0 16px', fontSize: 14, color: 'var(--on-surface-variant)' }}>{description}</p>
      <button
        onClick={onAction}
        style={{
          padding: 0,
          border: 'none',
          background: 'none',
          cursor: 'pointer',
          fontSize: 12,
          fontWeight: 700,
          color,
          fontFamily: 'inherit',
          textDecoration: 'none',
        }}
        onMouseEnter={(e) => (e.currentTarget.style.textDecoration = 'underline')}
        onMouseLeave={(e) => (e.currentTarget.style.textDecoration = 'none')}
      >
        {actionLabel}
      </button>
    </div>
  )
}

export default function SettingsPage() {
  const { user } = useAuth()
  const [section, setSection] = useState('business')
  const [form, setForm] = useState(EMPTY_FORM)
  const [base, setBase] = useState(EMPTY_FORM)
  const [fbOn, setFbOn] = useState(false)
  const [waOn, setWaOn] = useState(false)
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState(null)
  const [hovering, setHovering] = useState(false)
  const fileInputRef = useRef(null)
  const [logo, setLogo] = useState('')
  const [accentColor, setAccentColor] = useState('#4d41df')
  const [fontSize, setFontSize] = useState('14px')
  const [aiTone, setAiTone] = useState('Professional')
  const [autoGenerate, setAutoGenerate] = useState(true)
  const [curPass, setCurPass] = useState('')
  const [newPass, setNewPass] = useState('')
  const [savingAppearance, setSavingAppearance] = useState(false)
  const [savingAi, setSavingAi] = useState(false)

  useEffect(() => {
    loadSettings()
  }, [])

  const loadSettings = async () => {
    try {
      const s = await api.settings.get()
      const next = {
        business_name: s?.business_name || '',
        email: s?.email || '',
        address: s?.address || '',
        description: s?.description || '',
      }
      setForm(next)
      setBase(next)
      setFbOn(!!s?.platforms?.facebook?.enabled)
      setWaOn(!!s?.platforms?.whatsapp?.enabled)
      setLogo(s?.logo || '')
      setAccentColor(s?.appearance?.accent || '#4d41df')
      setFontSize(s?.appearance?.font_size || '14px')
      setAiTone(s?.ai?.tone || 'Professional')
      setAutoGenerate(s?.ai?.auto_generate !== false)
      applyAccent(s?.appearance?.accent || '#4d41df', s?.appearance?.font_size || '14px')
      localStorage.setItem('ai_agent_accent', s?.appearance?.accent || '#4d41df')
      localStorage.setItem('ai_agent_font', s?.appearance?.font_size || '14px')
    } catch {
      setForm(EMPTY_FORM)
    }
  }

  const update = (key, value) => setForm((prev) => ({ ...prev, [key]: value }))

  const save = async () => {
    setSaving(true)
    setMessage(null)
    try {
      await api.settings.update({ ...form, ...(logo ? { logo } : {}) })
      await loadSettings()
      setMessage({ type: 'success', text: 'Saved' })
    } catch (err) {
      setMessage({ type: 'error', text: err?.message || 'Failed to save settings' })
    } finally {
      setSaving(false)
    }
  }

  const discard = () => {
    setForm(base)
    setMessage(null)
  }

  const togglePlatform = async (key) => {
    const nextFb = key === 'facebook' ? !fbOn : fbOn
    const nextWa = key === 'whatsapp' ? !waOn : waOn
    if (key === 'facebook') setFbOn(nextFb)
    else setWaOn(nextWa)
    try {
      await api.settings.update({ platforms: { facebook: { enabled: nextFb }, whatsapp: { enabled: nextWa } } })
      await loadSettings()
      alert('Settings saved.')
    } catch (err) {
      alert(err?.message || 'Failed to save settings')
    }
  }

  const openLogoPicker = () => fileInputRef.current?.click()

  const onLogoChange = async (e) => {
    const file = e.target.files?.[0]
    if (!file) return
    try {
      const res = await api.upload([file])
      const url = res?.files?.[0]?.url || res?.url || res?.path || (Array.isArray(res) ? res[0]?.url || res[0]?.path : '')
      if (!url) throw new Error('Upload returned no URL')
      setLogo(url)
      await api.settings.update({ logo: url })
      await loadSettings()
      alert('Logo updated.')
    } catch (err) {
      alert(err?.message || 'Failed to upload logo')
    } finally {
      e.target.value = ''
    }
  }

  const redirectAction = (name) => () => alert(`Redirecting to ${name} authorization...`)

  const saveAppearance = async () => {
    setSavingAppearance(true)
    try {
      const accent = applyAccent(accentColor, fontSize)
      localStorage.setItem('ai_agent_accent', accent)
      localStorage.setItem('ai_agent_font', fontSize)
      await api.settings.update({ appearance: { accent, font_size: fontSize } })
      await loadSettings()
      alert('Settings saved.')
    } catch (err) {
      alert(err?.message || 'Failed to save settings')
    } finally {
      setSavingAppearance(false)
    }
  }

  const saveAi = async () => {
    setSavingAi(true)
    try {
      await api.settings.update({ ai: { tone: aiTone, auto_generate: autoGenerate } })
      await loadSettings()
      alert('Settings saved.')
    } catch (err) {
      alert(err?.message || 'Failed to save settings')
    } finally {
      setSavingAi(false)
    }
  }

  const exportData = async () => {
    try {
      const backup = await api.settings.exportData()
      const blob = new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json;charset=utf-8;' })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `localai-backup-${new Date().toISOString().slice(0, 10)}.json`
      a.click()
      URL.revokeObjectURL(url)
      alert('Settings exported.')
    } catch (err) {
      alert(err?.message || 'Failed to export data')
    }
  }

  const importFileRef = useRef(null)
  const openImportPicker = () => importFileRef.current?.click()

  const onImportFile = async (e) => {
    const file = e.target.files?.[0]
    if (!file) return
    try {
      const text = await file.text()
      const parsed = JSON.parse(text)
      const data = parsed?.data || parsed
      const res = await api.settings.importData({ data })
      alert(`Import complete. ${JSON.stringify(res?.imported || {})}`)
      await loadSettings()
    } catch (err) {
      alert(err?.message || 'Failed to import data')
    } finally {
      e.target.value = ''
    }
  }

  const [busy, setBusy] = useState(false)

  const clearAllData = async () => {
    if (!window.confirm('This will permanently delete all your campaigns, posts, messages and activities. Continue?')) return
    setBusy(true)
    try {
      await api.settings.clearAll()
      alert('All data cleared.')
    } catch (err) {
      alert(err?.message || 'Failed to clear data')
    } finally {
      setBusy(false)
    }
  }

  const changePassword = async () => {
    if (!newPass || newPass.length < 6) {
      alert('New password must be at least 6 characters.')
      return
    }
    try {
      const res = await api.settings.changePassword({ current_password: curPass, new_password: newPass })
      alert(res?.dev ? 'Password updated (dev mode).' : 'Password updated.')
      setCurPass('')
      setNewPass('')
    } catch (err) {
      alert(err?.message || 'Failed to change password')
    }
  }

  const sectionTitle = { margin: '0 0 24px', fontSize: 24, fontWeight: 600, fontFamily: "'Space Grotesk', sans-serif", color: 'var(--on-surface)' }

  const saveBar = (onClick, saving, label) => (
    <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 16, marginTop: 16, paddingTop: 24, borderTop: '1px solid var(--surface-variant)' }}>
      <button className="btn btn-primary btn-glow" onClick={onClick} disabled={saving}>
        {saving ? 'Saving…' : label}
      </button>
    </div>
  )

  const appearanceSection = (
    <section className="glass-panel" style={{ padding: 24, borderTop: '2px solid var(--secondary)' }}>
      <h2 style={sectionTitle}>Appearance</h2>
      <div className="field">
        <label>Theme Accent Color</label>
        <input
          className="input"
          type="color"
          value={accentColor}
          onChange={(e) => {
            const hex = e.target.value
            setAccentColor(hex)
            applyAccent(hex)
          }}
          style={{ width: 88, height: 44, padding: 4, cursor: 'pointer' }}
        />
      </div>
      <div className="field">
        <label>Font Size</label>
        <select
          className="select"
          value={fontSize}
          onChange={(e) => {
            const size = e.target.value
            setFontSize(size)
            applyAccent(accentColor, size)
          }}
        >
          <option value="14px">Small</option>
          <option value="16px">Medium</option>
          <option value="18px">Large</option>
        </select>
      </div>
      {saveBar(saveAppearance, savingAppearance, 'Save Appearance')}
    </section>
  )

  const aiSection = (
    <section className="glass-panel" style={{ padding: 24, borderTop: '2px solid var(--tertiary)' }}>
      <h2 style={sectionTitle}>AI Settings</h2>
      <div className="field">
        <label>AI Tone</label>
        <select className="select" value={aiTone} onChange={(e) => setAiTone(e.target.value)}>
          <option>Professional</option>
          <option>Friendly</option>
          <option>Casual</option>
          <option>Persuasive</option>
        </select>
      </div>
      <label className="row" style={{ gap: 8, alignItems: 'center', cursor: 'pointer', marginBottom: 16 }}>
        <input type="checkbox" checked={autoGenerate} onChange={(e) => setAutoGenerate(e.target.checked)} />
        Auto-generate content for new campaigns
      </label>
      {saveBar(saveAi, savingAi, 'Save AI Settings')}
    </section>
  )

  const dataSection = (
    <section className="glass-panel" style={{ padding: 24, borderTop: '2px solid var(--primary-container)' }}>
      <h2 style={sectionTitle}>Data Management</h2>
      <p className="muted" style={{ marginTop: 8, marginBottom: 20 }}>Back up your business data or restore from a previous backup. Exports include campaigns, posts, emails, messages and settings.</p>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 16 }}>
        <button className="btn btn-primary btn-glow" onClick={exportData}>
          <Icon name="download" size={18} /> Export Data
        </button>
        <button className="btn btn-outline-primary" onClick={openImportPicker}>
          <Icon name="upload" size={18} /> Import Backup
        </button>
        <input ref={importFileRef} type="file" accept=".json,application/json" style={{ display: 'none' }} onChange={onImportFile} />
      </div>
      <div style={{ marginTop: 24, paddingTop: 24, borderTop: '1px solid var(--surface-variant)' }}>
        <p className="muted" style={{ marginTop: 0, marginBottom: 12 }}>Delete all of your saved data permanently. This cannot be undone.</p>
        <button className="btn btn-outline-primary" style={{ color: 'var(--error, #b3261e)', borderColor: 'var(--error, #b3261e)' }} onClick={clearAllData} disabled={busy}>
          <Icon name="delete" size={18} /> {busy ? 'Clearing…' : 'Clear All Data'}
        </button>
      </div>
    </section>
  )

  const securitySection = (
    <section className="glass-panel" style={{ padding: 24, borderTop: '2px solid var(--tertiary)' }}>
      <h2 style={sectionTitle}>Security</h2>
      <p className="muted" style={{ marginTop: 8, marginBottom: 20 }}>Update your account password to keep your business data secure.</p>
      <div className="field">
        <label>Current Password</label>
        <input className="input" type="password" value={curPass} onChange={(e) => setCurPass(e.target.value)} />
      </div>
      <div className="field">
        <label>New Password</label>
        <input className="input" type="password" value={newPass} onChange={(e) => setNewPass(e.target.value)} />
      </div>
      <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 16, marginTop: 16, paddingTop: 24, borderTop: '1px solid var(--surface-variant)' }}>
        <button className="btn btn-primary btn-glow" onClick={changePassword}>Change Password</button>
      </div>
    </section>
  )

  const businessProfile = (
    <section className="glass-panel" style={{ padding: 24, borderTop: '2px solid var(--primary)' }}>
      <h2 style={{ margin: '0 0 24px', fontSize: 24, fontWeight: 600, fontFamily: "'Space Grotesk', sans-serif", color: 'var(--on-surface)' }}>Business Profile</h2>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 32, marginBottom: 24 }}>
        <div style={{ flexShrink: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 12 }}>
          <div
            onMouseEnter={() => setHovering(true)}
            onMouseLeave={() => setHovering(false)}
            style={{
              width: 128,
              height: 128,
              borderRadius: '50%',
              overflow: 'hidden',
              border: '4px solid var(--surface-container)',
              position: 'relative',
              cursor: 'pointer',
              background: 'var(--surface-container-low)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: 44,
              color: 'var(--primary)',
            }}
          >
            {logo || user?.picture ? <img src={logo || user.picture} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} /> : <Icon name="storefront" size={44} />}
            <div
              style={{
                position: 'absolute',
                inset: 0,
                background: 'rgba(0,0,0,0.5)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: '#ffffff',
                opacity: hovering ? 1 : 0,
                transition: 'opacity 0.2s',
              }}
            >
              <Icon name="photo_camera" size={28} />
            </div>
          </div>
          <button
            onClick={openLogoPicker}
            style={{ padding: 0, border: 'none', background: 'none', cursor: 'pointer', fontSize: 12, fontWeight: 700, color: 'var(--primary)', fontFamily: 'inherit' }}
            onMouseEnter={(e) => (e.currentTarget.style.textDecoration = 'underline')}
            onMouseLeave={(e) => (e.currentTarget.style.textDecoration = 'none')}
          >
            Change Logo
          </button>
          <input ref={fileInputRef} type="file" accept="image/*" style={{ display: 'none' }} onChange={onLogoChange} />
        </div>
        <div style={{ flexGrow: 1, minWidth: 280 }}>
          <div className="field">
            <label>Business Name</label>
            <input className="input" type="text" value={form.business_name} onChange={(e) => update('business_name', e.target.value)} />
          </div>
          <div className="field">
            <label>Contact Email</label>
            <input className="input" type="email" value={form.email} onChange={(e) => update('email', e.target.value)} />
          </div>
          <div className="field">
            <label>Business Address</label>
            <input className="input" type="text" value={form.address} onChange={(e) => update('address', e.target.value)} />
          </div>
          <div className="field">
            <label>Short Description</label>
            <textarea className="textarea" rows={3} value={form.description} onChange={(e) => update('description', e.target.value)} />
          </div>
        </div>
      </div>
      {message && (
        <div className={`alert ${message.type === 'success' ? 'alert-success' : 'alert-error'}`} role="status">
          {message.text}
        </div>
      )}
      <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 16, marginTop: 16, paddingTop: 24, borderTop: '1px solid var(--surface-variant)' }}>
        <button className="btn btn-outline-primary" onClick={discard}>Discard</button>
        <button className="btn btn-primary btn-glow" onClick={save} disabled={saving}>
          {saving ? 'Saving…' : 'Save Changes'}
        </button>
      </div>
    </section>
  )

  const platformSettings = (
    <section>
      <h2 style={{ margin: '0 0 24px', fontSize: 24, fontWeight: 600, fontFamily: "'Space Grotesk', sans-serif", color: 'var(--on-surface)' }}>Platform Settings</h2>
      <div className="grid grid-2">
        <PlatformCard
          title="Facebook"
          subtitle={fbOn ? 'Connected as @localai' : 'Not connected'}
          description="Sync posts and respond to Messenger inquiries automatically."
          actionLabel="Configure Permissions"
          color="#1877F2"
          icon="share"
          enabled={fbOn}
          onToggle={() => togglePlatform('facebook')}
          onAction={redirectAction('Facebook')}
        />
        <PlatformCard
          title="WhatsApp"
          subtitle={waOn ? 'Connected as @localai' : 'Not connected'}
          description="Enable AI-driven customer support via WhatsApp Business API."
          actionLabel="Connect Account"
          color="#25D366"
          icon="chat"
          enabled={waOn}
          onToggle={() => togglePlatform('whatsapp')}
          onAction={redirectAction('WhatsApp')}
        />
      </div>
    </section>
  )

  return (
    <div className="page-body">
      <div className="page-header2">
        <div>
          <h2 className="page-title2">Settings</h2>
          <p className="page-sub2">Manage your LocalAI Agent preferences and integrations.</p>
        </div>
      </div>

      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 24, alignItems: 'flex-start' }}>
        <div className="glass-panel" style={{ width: 280, flexShrink: 0, padding: 16, position: 'sticky', top: 96 }}>
          <nav style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {NAV_ITEMS.map((item) => (
              <button
                key={item.key}
                onClick={() => setSection(item.key)}
                style={{
                  width: '100%',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 12,
                  padding: 12,
                  borderRadius: 10,
                  border: 'none',
                  cursor: 'pointer',
                  textAlign: 'left',
                  fontSize: 14,
                  fontWeight: 600,
                  fontFamily: 'inherit',
                  transition: 'all 0.15s',
                  background: section === item.key ? 'var(--surface-container-high)' : 'transparent',
                  color: section === item.key ? 'var(--primary)' : 'var(--on-surface-variant)',
                }}
                onMouseEnter={(e) => {
                  if (section !== item.key) {
                    e.currentTarget.style.background = 'var(--surface-container-low)'
                    e.currentTarget.style.color = 'var(--primary)'
                  }
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.background = section === item.key ? 'var(--surface-container-high)' : 'transparent'
                  e.currentTarget.style.color = section === item.key ? 'var(--primary)' : 'var(--on-surface-variant)'
                }}
              >
                <Icon name={item.icon} size={20} filled={section === item.key} />
                {item.label}
              </button>
            ))}
          </nav>
        </div>

        <div style={{ flex: '1 1 480px', display: 'flex', flexDirection: 'column', gap: 32 }}>
          {section === 'business' && (
            <>
              {businessProfile}
              {platformSettings}
            </>
          )}
          {section === 'platforms' && platformSettings}
          {section === 'appearance' && appearanceSection}
          {section === 'ai' && aiSection}
          {section === 'data' && dataSection}
          {section === 'security' && securitySection}
        </div>
      </div>
    </div>
  )
}
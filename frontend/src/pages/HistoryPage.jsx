import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { api } from '../api.js'
import Icon from '../components/Icon.jsx'

const PLATFORMS = ['facebook', 'instagram', 'google_business', 'whatsapp', 'email']

const STATUSES = ['draft', 'scheduled', 'published', 'completed', 'archived']

const RANGES = [
  { value: '30', label: 'Last 30 Days' },
  { value: '90', label: 'Last 90 Days' },
  { value: 'year', label: 'This Year' },
  { value: 'all', label: 'All Time' },
  { value: 'custom', label: 'Custom Range' },
]

const PLATFORM_COLORS = {
  facebook: '#1877f2',
  instagram: '#e1306c',
  google_business: '#4285f4',
  whatsapp: '#00a884',
  email: '#7c3aed',
}

const STATUS_COLORS = {
  published: { bg: 'var(--green-soft)', color: 'var(--green)' },
  sent: { bg: 'var(--green-soft)', color: 'var(--green)' },
  completed: { bg: 'var(--green-soft)', color: 'var(--green)' },
  active: { bg: 'var(--green-soft)', color: 'var(--green)' },
  draft: { bg: 'var(--surface-variant)', color: 'var(--on-surface-variant)' },
  scheduled: { bg: 'rgba(77,65,223,0.1)', color: 'var(--primary)' },
  archived: { bg: 'var(--surface-container-high)', color: 'var(--on-surface-variant)' },
}

const compact = (n) =>
  n >= 1000 ? `${(n / 1000).toFixed(1).replace(/\.0$/, '')}k` : Number(n || 0).toLocaleString()

const formatDate = (iso) =>
  iso ? new Date(iso).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' }) : ''

const engagementTotal = (e = {}) => {
  if (e.likes || e.comments || e.shares) return (e.likes || 0) + (e.comments || 0) + (e.shares || 0)
  return e.clicks || e.opened || e.calls || e.replied || 0
}

const reachOf = (e = {}) => e.reach ?? e.views ?? e.delivered ?? 0

export default function HistoryPage() {
  const navigate = useNavigate()
  const [data, setData] = useState({ campaigns: [], total: 0 })
  const [platform, setPlatform] = useState('all')
  const [range, setRange] = useState('30')
  const [status, setStatus] = useState('all')
  const [hovered, setHovered] = useState(null)
  const [limit, setLimit] = useState(5)
  const [from, setFrom] = useState('')
  const [to, setTo] = useState('')

  const load = () => api.campaigns.list({ platform, status }).then(setData).catch(() => {})
  useEffect(() => {
    load()
    setLimit(5)
  }, [platform, range, status])

  const clear = () => {
    setPlatform('all')
    setRange('30')
    setStatus('all')
    setFrom('')
    setTo('')
  }

  const visible = useMemo(() => {
    const now = Date.now()
    return data.campaigns.filter((c) => {
      const stamp = c.created_at || c.schedule_time
      if (!stamp) return range === 'all' || range === 'custom'
      const t = new Date(stamp).getTime()
      if (range === '30') return now - t <= 30 * 86400000
      if (range === '90') return now - t <= 90 * 86400000
      if (range === 'year') return new Date(stamp).getFullYear() === new Date().getFullYear()
      if (range === 'custom') {
        const fromT = from ? new Date(from).getTime() : -Infinity
        const toT = to ? new Date(to).getTime() + 86400000 - 1 : Infinity
        return t >= fromT && t <= toT
      }
      return true
    })
  }, [data, range, from, to])

  const shown = visible.slice(0, limit)

  return (
    <div className="page-body">
      <div className="page-header2">
        <div>
          <h1 className="page-title2">Campaign History</h1>
          <div className="page-sub2">Review and manage your past and active marketing efforts.</div>
        </div>
      </div>

      <div
        className="glass-panel"
        style={{ padding: 12, display: 'flex', flexWrap: 'wrap', gap: 12, alignItems: 'center', justifyContent: 'space-between', marginBottom: 24 }}
      >
        <div className="row" style={{ flexWrap: 'wrap', gap: 8 }}>
          <select className="select" style={{ maxWidth: 160 }} value={platform} onChange={(e) => setPlatform(e.target.value)}>
            <option value="all">All Platforms</option>
            {PLATFORMS.map((p) => <option key={p} value={p}>{p === 'google_business' ? 'Google Business' : p}</option>)}
          </select>
          <select className="select" style={{ maxWidth: 160 }} value={range} onChange={(e) => setRange(e.target.value)}>
            {RANGES.map((r) => <option key={r.value} value={r.value}>{r.label}</option>)}
          </select>
          <select className="select" style={{ maxWidth: 160 }} value={status} onChange={(e) => setStatus(e.target.value)}>
            <option value="all">All Statuses</option>
            {STATUSES.map((s) => <option key={s} value={s}>{s.charAt(0).toUpperCase() + s.slice(1)}</option>)}
          </select>
        </div>
        <button className="btn" style={{ background: 'transparent', border: 'none', color: 'var(--primary)' }} onClick={clear}>
          Clear Filters
        </button>
      </div>

      {range === 'custom' && (
        <div className="glass-panel" style={{ padding: 12, display: 'flex', flexWrap: 'wrap', gap: 16, alignItems: 'flex-end', marginBottom: 24 }}>
          <div className="field" style={{ margin: 0 }}>
            <label>From</label>
            <input className="input" type="date" value={from} onChange={(e) => setFrom(e.target.value)} />
          </div>
          <div className="field" style={{ margin: 0 }}>
            <label>To</label>
            <input className="input" type="date" value={to} onChange={(e) => setTo(e.target.value)} />
          </div>
        </div>
      )}

      <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
        {shown.map((c) => {
          const e = c.engagement || {}
          const spend = e.spend ?? c.metadata?.spend
          const start = c.created_at
          const end = c.published_at || c.schedule_time
          const dateStr = start && end ? `${formatDate(start)} - ${formatDate(end)}` : formatDate(start || end)
          const accent = PLATFORM_COLORS[c.platform] || 'var(--primary)'
          const iconBg = PLATFORM_COLORS[c.platform] ? `${accent}1f` : 'rgba(77,65,223,0.1)'
          return (
            <div
              key={c.id}
              className="card"
              onMouseEnter={() => setHovered(c.id)}
              onMouseLeave={() => setHovered(null)}
              style={{ display: 'flex', flexDirection: 'column', border: '1px solid var(--outline-variant)' }}
            >
              <div className="row" style={{ justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 16 }}>
                <div className="row" style={{ alignItems: 'center', gap: 12 }}>
                  <div
                    style={{
                      width: 40,
                      height: 40,
                      borderRadius: '50%',
                      background: iconBg,
                      color: accent,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      flex: 'none',
                    }}
                  >
                    <Icon name={c.platform} size={20} filled />
                  </div>
                  <div>
                    <h3 className="card-title font-display" style={{ fontSize: 18, margin: 0 }}>{c.name}</h3>
                    <div className="muted" style={{ fontSize: 12 }}>{dateStr}</div>
                  </div>
                </div>
                <span className="badge" style={STATUS_COLORS[c.status] || { background: 'var(--surface-variant)', color: 'var(--on-surface-variant)' }}>
                  {c.status}
                </span>
              </div>

              <div
                className="grid grid-2"
                style={{ gridTemplateColumns: 'repeat(4, 1fr)', gap: 16, borderTop: '1px solid var(--surface-variant)', paddingTop: 16, marginBottom: 16 }}
              >
                <div>
                  <div className="muted" style={{ fontSize: 12, fontWeight: 700, marginBottom: 4 }}>Platform</div>
                  <div style={{ fontWeight: 600 }}>{c.platform_name}</div>
                </div>
                <div>
                  <div className="muted" style={{ fontSize: 12, fontWeight: 700, marginBottom: 4 }}>Reach</div>
                  <div style={{ fontWeight: 600 }}>{compact(reachOf(e))}</div>
                </div>
                <div>
                  <div className="muted" style={{ fontSize: 12, fontWeight: 700, marginBottom: 4 }}>Engagement</div>
                  <div style={{ fontWeight: 600 }}>{compact(engagementTotal(e))}</div>
                </div>
                <div>
                  <div className="muted" style={{ fontSize: 12, fontWeight: 700, marginBottom: 4 }}>Spend</div>
                  <div style={{ fontWeight: 600 }}>{spend != null ? `$${Number(spend).toFixed(2)}` : '$0.00'}</div>
                </div>
              </div>

              <div
                className="row"
                style={{ justifyContent: 'flex-end', flexWrap: 'wrap', gap: 4, marginTop: 'auto', opacity: hovered === c.id ? 1 : 0, transition: 'opacity 0.2s' }}
              >
                <button type="button" className="btn btn-sm" style={{ background: 'transparent', border: 'none', color: 'var(--primary)' }} onClick={() => navigate('/analytics')}>
                  <Icon name="analytics" size={16} /> View Analytics
                </button>
                <button
                  type="button"
                  className="btn btn-sm"
                  style={{ background: 'transparent', border: 'none', color: 'var(--on-surface-variant)' }}
                  onClick={() => api.campaigns.duplicate(c.id).then(() => { load(); setHovered(null) }).catch((err) => alert(err.message))}
                >
                  <Icon name="content_copy" size={16} /> Duplicate
                </button>
                <button type="button" className="btn btn-sm" style={{ background: 'transparent', border: 'none', color: 'var(--on-surface-variant)' }} onClick={() => navigate(`/create?edit=${c.id}`)}>
                  <Icon name="edit" size={16} /> Edit
                </button>
                <button
                  type="button"
                  className="btn btn-sm"
                  style={{ background: 'transparent', border: 'none', color: 'var(--red, #dc2626)' }}
                  onClick={async () => {
                    if (!window.confirm(`Delete campaign "${c.name}"? This cannot be undone.`)) return
                    try {
                      await api.campaigns.remove(c.id)
                      load()
                      setHovered(null)
                    } catch (err) {
                      alert(err.message || 'Failed to delete campaign')
                    }
                  }}
                >
                  <Icon name="trash" size={16} /> Delete
                </button>
              </div>
            </div>
          )
        })}
      </div>

      {!shown.length && <div className="empty">No campaigns match your filters.</div>}

      {visible.length > limit && (
        <div style={{ marginTop: 24, textAlign: 'center' }}>
          <button type="button" className="btn" onClick={() => setLimit((l) => l + 5)}>Load More</button>
        </div>
      )}
    </div>
  )
}
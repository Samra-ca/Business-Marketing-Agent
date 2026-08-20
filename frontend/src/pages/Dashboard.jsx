import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { api } from '../api.js'
import Icon from '../components/Icon.jsx'
import { useAuth } from '../auth/AuthContext.jsx'
import CampaignPerformanceChart from '../components/CampaignPerformanceChart.jsx'

function timeAgo(ts) {
  if (!ts) return ''
  const diff = Date.now() - new Date(ts).getTime()
  const mins = Math.floor(diff / 60000)
  if (mins < 1) return 'just now'
  if (mins < 60) return `${mins}m ago`
  const hrs = Math.floor(mins / 60)
  if (hrs < 24) return `${hrs}h ago`
  return `${Math.floor(hrs / 24)}d ago`
}

function fmt(n) {
  if (n == null) return '0'
  if (n >= 1000000) return (n / 1000000).toFixed(1).replace(/\.0$/, '') + 'M'
  if (n >= 1000) return (n / 1000).toFixed(1).replace(/\.0$/, '') + 'K'
  return String(n)
}

function exportCSV(filename, rows) {
  const esc = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`
  const csv = rows.map((r) => r.map(esc).join(',')).join('\r\n')
  const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
  URL.revokeObjectURL(url)
}

const STATIC_DIST = [
  { name: 'Google Ads', color: '#6C63FF', percent: 45 },
  { name: 'Facebook', color: '#FF6584', percent: 30 },
  { name: 'Instagram', color: '#4f44e2', percent: 15 },
  { name: 'Other', color: '#e4e1ee', percent: 10 },
]
const STATIC_TOTAL = 124

const TREND_DOWN = { field: 'horizontal_rule', up: false }

function badgeFor(a) {
  const t = (a?.type || '').toLowerCase()
  if (t.includes('campaign')) return { text: 'Active', cls: 'active' }
  if (t.includes('insight')) return { text: 'New Insight', cls: 'scheduled' }
  if (t.includes('draft')) return { text: 'Draft', cls: 'draft' }
  if (t.includes('email') || t.includes('whatsapp') || t.includes('post')) return { text: 'Sent', cls: 'sent' }
  if (t.includes('warning')) return { text: 'Warning', cls: 'pending' }
  return { text: 'Completed', cls: 'completed' }
}

function channelLabel(a) {
  if (a?.channel) return a.channel
  const t = (a?.type || '').toLowerCase()
  if (t.includes('email')) return 'Email'
  if (t.includes('whatsapp')) return 'WhatsApp'
  if (t.includes('campaign') || t.includes('post')) return 'Social'
  if (t.includes('insight')) return 'AI'
  return 'Social'
}

function activityEmoji(a) {
  const t = (a?.type || '').toLowerCase()
  if (t.includes('sentiment') || t.includes('insight')) return '💡'
  if (t.includes('warning')) return '⚠️'
  if (t.includes('post')) return '📣'
  if (t.includes('email')) return '📧'
  if (t.includes('whatsapp')) return '💬'
  if (t.includes('schedule')) return '📅'
  if (t.includes('draft')) return '✏️'
  if (t.includes('publish') || t.includes('published')) return '🚀'
  if (t.includes('completed') || t.includes('complete')) return '✅'
  return '📊'
}

export default function Dashboard() {
  const { user } = useAuth()
  const [data, setData] = useState(null)
  const [activity, setActivity] = useState([])
  const [dist, setDist] = useState(null)
  const [days, setDays] = useState(7)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    Promise.all([
      api.dashboard.overview(),
      api.dashboard.recentActivity(8),
      api.dashboard.platformDistribution(),
    ])
      .then(([overview, recentActivity, platformDistribution]) => {
        setData(overview)
        setActivity(recentActivity)
        setDist(platformDistribution)
      })
      .catch((e) => {
        console.error(e)
        setDist({
          distribution: STATIC_DIST.map((d) => ({
            name: d.name,
            color: d.color,
            count: Math.round((d.percent / 100) * STATIC_TOTAL),
          })),
          total: STATIC_TOTAL,
        })
      })
      .finally(() => setLoading(false))
  }, [user])

  if (loading) return <div className="spinner" />

  // Build donut from live distribution, else static sample
  let donut = STATIC_DIST
  let donutTotal = STATIC_TOTAL
  if (dist) {
    const total = dist.total
    donutTotal = total
    donut = (dist.distribution || []).map((d) => ({
      name: d.name,
      color: d.color,
      percent: total ? Math.round((d.count / total) * 100) : 0,
    }))
  }

  let acc = 0
  const slices = donut.map((d) => {
    const from = acc
    acc += d.percent
    return { ...d, from, to: acc }
  })

  const metrics = [
    { label: 'Total Campaigns', value: fmt(data?.total_campaigns?.value), trend: data?.total_campaigns?.trend || '+12%', icon: 'campaign', color: 'var(--primary)', iconBg: 'rgba(77,65,223,0.12)', border: 'var(--primary)' },
    { label: 'Avg Engagement', value: `${data?.avg_engagement?.value ?? 0}%`, trend: data?.avg_engagement?.trend || '+0.5%', icon: 'thumb_up', color: 'var(--secondary)', iconBg: 'rgba(176,40,75,0.12)', border: 'var(--secondary)' },
    { label: 'Active Campaigns', value: fmt(data?.active_campaigns?.value), trend: data?.active_campaigns?.trend || '0%', icon: 'bolt', color: 'var(--primary-container)', iconBg: 'rgba(103,93,249,0.14)', border: 'var(--primary-container)', trendDown: true },
    { label: 'Total Reach', value: fmt(data?.total_reach?.value), trend: data?.total_reach?.trend || '+24%', icon: 'groups', color: 'var(--tertiary)', iconBg: 'rgba(145,72,0,0.12)', border: 'var(--tertiary)' },
  ]

  const quickGrid = [
    { id: 'new', label: 'New Post', icon: 'add_circle', color: 'var(--primary)', route: '/create' },
    { id: 'analytics', label: 'View Analytics', icon: 'bar_chart', color: 'var(--secondary)', route: '/analytics' },
    { id: 'templates', label: 'Templates', icon: 'dashboard_customize', color: 'var(--tertiary)', route: '/history' },
    { id: 'connect', label: 'Connect Socials', icon: 'link', color: 'var(--primary-container)', route: '/settings' },
  ]

  const handleExport = async () => {
    const rows = [['Metric', 'Value', 'Trend']]
    for (const m of metrics) rows.push([m.label, m.value, m.trend || ''])
    rows.push([])
    rows.push(['Platform', 'Count', 'Percent'])
    for (const s of donut) rows.push([s.name, Math.round((s.percent / 100) * donutTotal), `${s.percent}%`])
    rows.push([])
    rows.push(['Total', donutTotal, '100%'])
    let perfData = []
    try { perfData = await api.dashboard.performance(days) } catch { /* ignore */ }
    if (perfData?.performance?.length) {
      rows.push([])
      rows.push(['Campaign', 'Platform', 'Status', 'Reach', 'Engagement', 'Engagement Rate'])
      for (const p of perfData.performance) {
        rows.push([p.name, p.platform_name || p.platform, p.status, p.reach, p.engagement_total, `${p.engagement_rate ?? 0}%`])
      }
    }
    exportCSV('dashboard-report.csv', rows)
  }

  return (
    <div className="page-body">
      {/* Welcome header */}
      <div className="page-header2">
        <div>
          <h2 className="page-title2" style={{ fontSize: 28 }}>Overview Dashboard</h2>
          <p className="page-sub2">Here's what's happening with your marketing efforts today.</p>
        </div>
        <div className="row">
          <select
            className="select"
            value={days}
            onChange={(e) => setDays(Number(e.target.value))}
            style={{ width: 'auto', minWidth: 150, borderRadius: 999, padding: '10px 16px', fontWeight: 600 }}
          >
            <option value={7}>Last 7 Days</option>
            <option value={14}>Last 14 Days</option>
            <option value={30}>Last 30 Days</option>
            <option value={90}>Last 90 Days</option>
          </select>
          <button className="btn" style={{ background: 'var(--surface-container-high)' }} onClick={handleExport}>
            <Icon name="download" size={18} /> Export
          </button>
        </div>
      </div>

      {/* Metric cards */}
      <div className="grid grid-4">
        {metrics.map((m, i) => (
          <div key={m.label} className="metric-card animate-float">
            <div className="metric-top">
              <div className="metric-icon">
                <Icon name={m.icon} size={22} />
              </div>
              <span className="metric-trend" style={m.trendDown ? { color: 'var(--secondary)' } : undefined}>
                <Icon name={m.trendDown ? TREND_DOWN.field : 'trending_up'} size={16} /> {m.trend}
              </span>
            </div>
            <div className="metric-label">{m.label}</div>
            <div className="metric-value">{m.value}</div>
          </div>
        ))}
      </div>

      {/* Charts section */}
      <div className="grid grid-12 mt-3">
        <div className="card" style={{ gridColumn: 'span 8' }}>
          <div className="card-header">
            <span className="card-title">Campaign Performance</span>
            <div className="row" style={{ gap: 16 }}>
              <span className="row" style={{ gap: 6 }}><span className="dot" style={{ background: 'var(--primary)' }} /> Reach</span>
              <span className="row" style={{ gap: 6 }}><span className="dot" style={{ background: 'var(--secondary)' }} /> Engagement</span>
            </div>
          </div>
          <CampaignPerformanceChart days={days} />
        </div>

        <div className="glass-panel" style={{ padding: 24, gridColumn: 'span 4', display: 'flex', flexDirection: 'column' }}>
          <h3 className="card-title" style={{ marginBottom: 20 }}>Platform Distribution</h3>
          <div style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
            {/* Donut via conic-gradient */}
            <div
              style={{
                width: 192,
                height: 192,
                borderRadius: '50%',
                position: 'relative',
                background: `conic-gradient(${slices.map((s) => `${s.color} ${s.from}% ${s.to}%`).join(', ')})`,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                marginBottom: 24,
              }}
            >
              <div style={{ width: 128, height: 128, borderRadius: '50%', background: 'rgba(255,255,255,0.92)', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
                <span className="font-display" style={{ fontSize: 24, fontWeight: 700, color: 'var(--on-surface)' }}>{donutTotal}</span>
                <span style={{ fontSize: 12, fontWeight: 700, color: 'var(--on-surface-variant)' }}>Total</span>
              </div>
            </div>
            {/* Legend */}
            <div style={{ width: '100%' }}>
              {slices.map((s) => (
                <div key={s.name} className="row" style={{ justifyContent: 'space-between', padding: '6px 0' }}>
                  <div className="row" style={{ gap: 8 }}>
                    <span className="dot" style={{ background: s.color }} />
                    <span style={{ fontWeight: 600, fontSize: 14 }}>{s.name}</span>
                  </div>
                  <span style={{ fontWeight: 700, fontSize: 14 }}>{s.percent}%</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Bottom: Activity + Quick Actions */}
      <div className="grid grid-12 mt-3">
        <div className="card" style={{ gridColumn: 'span 8' }}>
          <div className="card-header">
            <span className="card-title">Recent Activity</span>
            <Link to="/history" className="btn btn-sm btn-outline-primary">View All</Link>
          </div>
          {activity.length ? (
            activity.map((a, idx) => {
              const b = badgeFor(a)
              return (
                <div key={a.id || idx} className="activity-item">
                  <div className="row" style={{ gap: 14 }}>
                    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4 }}>
<div className="activity-dot" style={{ background: 'rgba(77,65,223,0.1)', color: 'var(--primary)' }}>
  <span style={{ fontSize: 16 }}>{activityEmoji(a)}</span>
</div>
                      <span style={{ fontSize: 11, fontWeight: 600, color: 'var(--on-surface-variant)' }}>{channelLabel(a)}</span>
                    </div>
                    <div>
                      <div className="activity-msg">{a.message}</div>
                      <div className="activity-time">{timeAgo(a.created_at)}</div>
                    </div>
                  </div>
                  <span className={`badge ${b.cls}`}>{b.text}</span>
                </div>
              )
            })
          ) : (
            <div className="empty">No recent activity.</div>
          )}
        </div>

        <div className="card" style={{ gridColumn: 'span 4' }}>
          <div className="card-header">
            <span className="card-title">Quick Actions</span>
          </div>
          <div className="grid" style={{ gridTemplateColumns: '1fr 1fr', gap: 14 }}>
            {quickGrid.map((q) => (
              <Link
                key={q.id}
                to={q.route}
                className="glass-panel"
                style={{ border: '1px solid rgba(199,196,216,0.5)', borderRadius: 12, padding: 20, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8, cursor: 'pointer', textDecoration: 'none', color: 'var(--on-surface)' }}
              >
                <Icon name={q.icon} size={34} filled />
                <span style={{ fontWeight: 600, fontSize: 14, textAlign: 'center' }}>{q.label}</span>
              </Link>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
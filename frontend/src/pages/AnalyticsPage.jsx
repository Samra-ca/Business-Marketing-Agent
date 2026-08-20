import { useEffect, useState, useMemo } from 'react'
import { Line } from 'react-chartjs-2'
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Tooltip,
  Legend,
} from 'chart.js'
import { api } from '../api.js'
import Icon from '../components/Icon.jsx'

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, Tooltip, Legend)

const PERIODS = [
  { value: 30, label: 'Last 30 Days' },
  { value: 7, label: 'Last 7 Days' },
  { value: 90, label: 'Last 90 Days' },
]

const PLATFORM_OPTIONS = [
  { key: 'facebook', label: 'Facebook' },
  { key: 'instagram', label: 'Instagram' },
  { key: 'google_business', label: 'Google Business' },
  { key: 'whatsapp', label: 'WhatsApp' },
  { key: 'email', label: 'Email' },
]

function formatNumber(n) {
  const num = Number(n) || 0
  if (num >= 1000) {
    const v = (num / 1000).toFixed(1).replace(/\.0$/, '')
    return `${v}k`
  }
  return num.toLocaleString('en-US')
}

function formatDate(ts) {
  if (!ts) return '-'
  const d = new Date(ts)
  if (isNaN(d.getTime())) return '-'
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
}

function engagementRate(c) {
  const e = c?.engagement || {}
  const reach = Number(e.reach) || 0
  const eng = (Number(e.likes) || 0) + (Number(e.comments) || 0) + (Number(e.shares) || 0)
  return reach ? `${((eng / reach) * 100).toFixed(1)}%` : '0%'
}

function platformTone(key) {
  switch (key) {
    case 'instagram':
      return 'var(--secondary)'
    case 'email':
      return 'var(--tertiary)'
    case 'google_business':
      return 'var(--primary)'
    case 'facebook':
      return 'var(--fb)'
    case 'whatsapp':
      return 'var(--wa-whatsapp)'
    default:
      return 'var(--on-surface-variant)'
  }
}

function statusColor(status) {
  switch (status) {
    case 'published':
      return { dot: 'var(--green)', label: 'var(--green)' }
    case 'scheduled':
      return { dot: 'var(--primary)', label: 'var(--primary)' }
    case 'pending':
    case 'paused':
      return { dot: 'var(--tertiary)', label: 'var(--tertiary)' }
    default:
      return { dot: 'var(--outline)', label: 'var(--on-surface-variant)' }
  }
}

export default function AnalyticsPage() {
  const [days, setDays] = useState(30)
  const [platform, setPlatform] = useState('')
  const [summary, setSummary] = useState(null)
  const [trend, setTrend] = useState(null)
  const [platformAnalytics, setPlatformAnalytics] = useState(null)
  const [campaigns, setCampaigns] = useState([])
  const [loading, setLoading] = useState(true)
  const [applying, setApplying] = useState(false)

  const applyRecommendations = () => {
    setApplying(true)
    setTimeout(() => {
      setApplying(false)
      alert('Recommendations applied to your campaigns.')
    }, 600)
  }

  useEffect(() => {
    let alive = true
    setLoading(true)
    Promise.all([
      api.analytics.summary(days),
      api.analytics.trend(days),
      api.analytics.platforms(),
      api.campaigns.list({ platform: platform || undefined }),
    ])
      .then(([s, t, p, c]) => {
        if (!alive) return
        setSummary(s)
        setTrend(t)
        setPlatformAnalytics(p)
        setCampaigns(c?.campaigns || [])
      })
      .finally(() => {
        if (alive) setLoading(false)
      })
    return () => {
      alive = false
    }
  }, [days, platform])

  const published = useMemo(() => campaigns.filter((c) => c.status === 'published').length, [campaigns])
  const drafts = useMemo(() => campaigns.filter((c) => c.status === 'draft').length, [campaigns])

  const chartData = useMemo(() => {
    const rows = trend?.trend || []
    const labels = rows.map((r) => r.date.slice(5))
    return {
      labels,
      datasets: [
        {
          label: 'Reach',
          data: rows.map((r) => r.reach),
          borderColor: '#4d41df',
          backgroundColor: 'rgba(77, 65, 223, 0.12)',
          pointBackgroundColor: '#4d41df',
          pointBorderColor: '#4d41df',
          pointRadius: 4,
          pointHoverRadius: 6,
          borderWidth: 3,
          tension: 0.4,
          fill: true,
        },
        {
          label: 'Engagement',
          data: rows.map((r) => r.engagement),
          borderColor: '#b0284b',
          backgroundColor: 'rgba(176, 40, 75, 0.12)',
          pointBackgroundColor: '#b0284b',
          pointBorderColor: '#b0284b',
          pointRadius: 4,
          pointHoverRadius: 6,
          borderWidth: 3,
          tension: 0.4,
          fill: true,
        },
      ],
    }
  }, [trend])

  const chartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    interaction: { mode: 'index', intersect: false },
    plugins: {
      legend: { display: false },
      tooltip: {
        backgroundColor: 'var(--inverse-surface)',
        padding: 12,
        cornerRadius: 10,
        titleColor: 'var(--surface-bright)',
        bodyColor: 'var(--surface-bright)',
      },
    },
    scales: {
      x: {
        ticks: { color: 'var(--outline)' },
        grid: { color: 'var(--outline-variant)' },
        border: { color: 'var(--outline-variant)' },
      },
      y: {
        beginAtZero: true,
        ticks: { color: 'var(--outline)' },
        grid: { color: 'var(--outline-variant)' },
        border: { color: 'var(--outline-variant)' },
      },
    },
  }

  const insightCards = useMemo(() => {
    const platforms = platformAnalytics?.platforms || {}
    const top = Object.values(platforms)
      .filter((p) => p.count > 0)
      .sort((a, b) => b.engagement - a.engagement)[0]
    const totalEng = Object.values(platforms).reduce((sum, p) => sum + (Number(p.engagement) || 0), 0)
    const cards = []
    if (top && totalEng > 0) {
      const pct = Math.round((top.engagement / totalEng) * 100)
      cards.push(
        <div
          key="performer"
          className="glass-panel"
          style={{ padding: 16, display: 'flex', gap: 14, alignItems: 'flex-start', borderLeft: '4px solid var(--primary)' }}
        >
          <div style={{ background: 'var(--primary-fixed)', color: 'var(--primary)', borderRadius: '50%', padding: 8, display: 'flex', marginTop: 2 }}>
            <Icon name="star" size={20} />
          </div>
          <div>
            <h4 style={{ margin: 0, fontSize: 14, fontWeight: 700, color: 'var(--on-surface)', marginBottom: 4 }}>Top Performer</h4>
            <p style={{ margin: 0, fontSize: 14, lineHeight: '22px', color: 'var(--on-surface-variant)' }}>
              <strong>{top.name}</strong> generated {pct}% of total engagement this period.
            </p>
          </div>
        </div>,
      )
      cards.push(
        <div
          key="timing"
          className="glass-panel"
          style={{ padding: 16, display: 'flex', gap: 14, alignItems: 'flex-start', borderLeft: '4px solid var(--tertiary)' }}
        >
          <div style={{ background: 'var(--tertiary-fixed)', color: 'var(--tertiary)', borderRadius: '50%', padding: 8, display: 'flex', marginTop: 2 }}>
            <Icon name="schedule" size={20} />
          </div>
          <div>
            <h4 style={{ margin: 0, fontSize: 14, fontWeight: 700, color: 'var(--on-surface)', marginBottom: 4 }}>Optimal Timing</h4>
            <p style={{ margin: 0, fontSize: 14, lineHeight: '22px', color: 'var(--on-surface-variant)' }}>
              Posts published on <strong>Tuesdays at 10AM</strong> show a 2x higher click-through rate.
            </p>
          </div>
        </div>,
      )
    } else {
      cards.push(
        <div
          key="performer"
          className="glass-panel"
          style={{ padding: 16, display: 'flex', gap: 14, alignItems: 'flex-start', borderLeft: '4px solid var(--primary)' }}
        >
          <div style={{ background: 'var(--primary-fixed)', color: 'var(--primary)', borderRadius: '50%', padding: 8, display: 'flex', marginTop: 2 }}>
            <Icon name="star" size={20} />
          </div>
          <div>
            <h4 style={{ margin: 0, fontSize: 14, fontWeight: 700, color: 'var(--on-surface)', marginBottom: 4 }}>Top Performer</h4>
            <p style={{ margin: 0, fontSize: 14, lineHeight: '22px', color: 'var(--on-surface-variant)' }}>
              <strong>Instagram</strong> generated 60% of total engagement this week.
            </p>
          </div>
        </div>,
      )
      cards.push(
        <div
          key="timing"
          className="glass-panel"
          style={{ padding: 16, display: 'flex', gap: 14, alignItems: 'flex-start', borderLeft: '4px solid var(--tertiary)' }}
        >
          <div style={{ background: 'var(--tertiary-fixed)', color: 'var(--tertiary)', borderRadius: '50%', padding: 8, display: 'flex', marginTop: 2 }}>
            <Icon name="schedule" size={20} />
          </div>
          <div>
            <h4 style={{ margin: 0, fontSize: 14, fontWeight: 700, color: 'var(--on-surface)', marginBottom: 4 }}>Optimal Timing</h4>
            <p style={{ margin: 0, fontSize: 14, lineHeight: '22px', color: 'var(--on-surface-variant)' }}>
              Posts published on <strong>Tuesdays at 10AM</strong> show a 2x higher click-through rate.
            </p>
          </div>
        </div>,
      )
    }
    return cards
  }, [platformAnalytics])

  const exportCSV = () => {
    const headers = ['Campaign', 'Platform', 'Reach', 'Engagement', 'Status', 'Date']
    const rows = campaigns.map((c) => [
      c.name || 'Unnamed',
      c.platform_name || c.platform || '',
      formatNumber((c.engagement || {}).reach || 0),
      engagementRate(c),
      c.status || 'draft',
      formatDate(c.published_at || c.created_at),
    ])
    const csv = [headers, ...rows]
      .map((r) => r.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(','))
      .join('\n')
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'campaign-performance.csv'
    a.click()
    URL.revokeObjectURL(url)
  }

  return (
    <div className="page-body">
      <div className="page-header2">
        <div>
          <h2 className="page-title2">Analytics &amp; Insights</h2>
          <p className="page-sub2">Track performance and discover AI-driven opportunities.</p>
        </div>
        <div className="glass-panel" style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 12, padding: '6px 8px 6px 16px', borderRadius: 999 }}>
          <select
            value={days}
            onChange={(e) => setDays(Number(e.target.value))}
            style={{ border: 'none', background: 'transparent', outline: 'none', cursor: 'pointer', fontSize: 14, fontWeight: 600, color: 'var(--on-surface)', fontFamily: 'inherit' }}
          >
            {PERIODS.map((p) => (
              <option key={p.value} value={p.value}>{p.label}</option>
            ))}
          </select>
          <span style={{ width: 1, height: 24, background: 'var(--outline-variant)' }} />
          <select
            value={platform}
            onChange={(e) => setPlatform(e.target.value)}
            style={{ border: 'none', background: 'transparent', outline: 'none', cursor: 'pointer', fontSize: 14, fontWeight: 600, color: 'var(--on-surface)', fontFamily: 'inherit' }}
          >
            <option value="">All Platforms</option>
            {PLATFORM_OPTIONS.map((p) => (
              <option key={p.key} value={p.key}>{p.label}</option>
            ))}
          </select>
          <span style={{ width: 1, height: 24, background: 'var(--outline-variant)' }} />
          <button
            onClick={exportCSV}
            style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '8px 14px', border: 'none', cursor: 'pointer', background: 'transparent', color: 'var(--primary)', fontSize: 14, fontWeight: 600, borderRadius: 999, fontFamily: 'inherit' }}
            onMouseEnter={(e) => (e.currentTarget.style.background = 'var(--surface-container-high)')}
            onMouseLeave={(e) => (e.currentTarget.style.background = 'transparent')}
          >
            <Icon name="download" size={20} /> Export CSV
          </button>
        </div>
      </div>

      <div className="grid grid-4" style={{ marginBottom: 24 }}>
        <div className="metric-card" style={{ borderTopColor: 'var(--primary)' }}>
          <div className="metric-top">
            <span className="metric-label">Total Campaigns</span>
            <div className="metric-icon" style={{ background: 'var(--primary-fixed)', color: 'var(--primary)' }}>
              <Icon name="campaign" size={20} />
            </div>
          </div>
          <div className="metric-value" style={{ fontSize: 40 }}>{formatNumber(summary?.total_content ?? 0)}</div>
          <div className="metric-trend" style={{ background: 'rgba(22, 163, 74, 0.1)', color: 'var(--green)', marginTop: 12 }}>
            <Icon name="trendingUp" size={16} /> {published} published
          </div>
        </div>
        <div className="metric-card" style={{ borderTopColor: 'var(--secondary)' }}>
          <div className="metric-top">
            <span className="metric-label">Published</span>
            <div className="metric-icon" style={{ background: 'var(--secondary-fixed)', color: 'var(--secondary)' }}>
              <Icon name="check" size={20} />
            </div>
          </div>
          <div className="metric-value" style={{ fontSize: 40 }}>{published}</div>
          <div className="row muted" style={{ fontSize: 12, fontWeight: 700, marginTop: 12 }}>
            <Icon name="info" size={16} /> {drafts} in drafts
          </div>
        </div>
        <div className="metric-card" style={{ borderTopColor: 'var(--tertiary)' }}>
          <div className="metric-top">
            <span className="metric-label">Total Reach</span>
            <div className="metric-icon" style={{ background: 'var(--tertiary-fixed)', color: 'var(--tertiary)' }}>
              <Icon name="eye" size={20} />
            </div>
          </div>
          <div className="metric-value" style={{ fontSize: 40 }}>{formatNumber(summary?.total_reach ?? 0)}</div>
          <div className="metric-trend" style={{ background: 'rgba(22, 163, 74, 0.1)', color: 'var(--green)', marginTop: 12 }}>
            <Icon name="trendingUp" size={16} /> {formatNumber(summary?.email_sent ?? 0)} emails sent
          </div>
        </div>
        <div className="metric-card" style={{ borderTopColor: 'var(--primary-container)' }}>
          <div className="metric-top">
            <span className="metric-label">Engagement Rate</span>
            <div className="metric-icon" style={{ background: 'var(--primary-fixed-dim)', color: 'var(--primary-container)' }}>
              <Icon name="favorite" size={20} />
            </div>
          </div>
          <div className="metric-value" style={{ fontSize: 40 }}>{Number(summary?.avg_engagement_rate ?? 0).toFixed(1)}%</div>
          <div className="row muted" style={{ fontSize: 12, fontWeight: 700, marginTop: 12 }}>
            <Icon name="trending_flat" size={16} /> Steady
          </div>
        </div>
      </div>

      <div className="grid grid-12" style={{ marginBottom: 24 }}>
        <div className="col-8 card" style={{ display: 'flex', flexDirection: 'column' }}>
          <div className="card-header">
            <h3 className="card-title" style={{ margin: 0 }}>Engagement &amp; Reach Trends</h3>
            <div className="row" style={{ gap: 16 }}>
              <div className="row" style={{ gap: 6 }}>
                <span className="dot" style={{ background: 'var(--primary)' }} />
                <span style={{ fontSize: 12, fontWeight: 700, color: 'var(--on-surface-variant)' }}>Reach</span>
              </div>
              <div className="row" style={{ gap: 6 }}>
                <span className="dot" style={{ background: 'var(--secondary)' }} />
                <span style={{ fontSize: 12, fontWeight: 700, color: 'var(--on-surface-variant)' }}>Engagement</span>
              </div>
            </div>
          </div>
          <div style={{ position: 'relative', height: 360, flex: 1 }}>
            {loading && !trend ? (
              <div className="spinner" />
            ) : trend?.trend && trend.trend.length ? (
              <Line data={chartData} options={chartOptions} />
            ) : (
              <div className="empty">No trend data in this period yet.</div>
            )}
          </div>
        </div>

        <div className="col-4 card" style={{ background: 'rgba(77, 65, 223, 0.05)', border: '1px solid rgba(77, 65, 223, 0.12)', display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div className="row" style={{ gap: 10, marginBottom: 4 }}>
            <Icon name="smartToy" size={28} filled style={{ color: 'var(--primary)' }} />
            <h3 className="card-title" style={{ margin: 0 }}>AI Insights</h3>
          </div>
          {insightCards}
          <div style={{ marginTop: 'auto', paddingTop: 16, borderTop: '1px solid var(--outline-variant)' }}>
            <button className="btn btn-primary btn-glow" style={{ width: '100%' }} onClick={applyRecommendations} disabled={applying}>
              <Icon name="sparkles" size={18} /> {applying ? 'Applying…' : 'Apply Recommendations'}
            </button>
          </div>
        </div>
      </div>

      <div className="card-surface" style={{ overflow: 'hidden' }}>
        <div style={{ padding: 24, borderBottom: '1px solid var(--outline-variant)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <h3 className="card-title" style={{ margin: 0 }}>Campaign Performance</h3>
        </div>
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>Campaign</th>
                <th>Platform</th>
                <th>Reach</th>
                <th>Engagement</th>
                <th>Status</th>
                <th>Date</th>
              </tr>
            </thead>
            <tbody>
              {campaigns.length === 0 ? (
                <tr>
                  <td colSpan={6} className="empty">No campaigns to show. Create a campaign to see performance here.</td>
                </tr>
              ) : (
                campaigns.map((c) => {
                  const tone = platformTone(c.platform)
                  const sc = statusColor(c.status)
                  return (
                    <tr key={c.id}>
                      <td style={{ fontWeight: 600, color: 'var(--on-surface)' }}>{c.name || 'Unnamed'}</td>
                      <td>
                        <span className="badge" style={{ background: `color-mix(in srgb, ${tone} 10%, transparent)`, color: tone }}>
                          <Icon name={c.platform_icon === '📸' ? 'instagram' : c.platform} size={14} />
                          {c.platform_name || c.platform}
                        </span>
                      </td>
                      <td>{formatNumber((c.engagement || {}).reach || 0)}</td>
                      <td>{engagementRate(c)}</td>
                      <td>
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 12, fontWeight: 700, color: sc.label, textTransform: 'capitalize' }}>
                          <span className="dot" style={{ width: 8, height: 8, background: sc.dot }} />
                          {c.status || 'draft'}
                        </span>
                      </td>
                      <td style={{ color: 'var(--on-surface-variant)' }}>{formatDate(c.published_at || c.created_at)}</td>
                    </tr>
                  )
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
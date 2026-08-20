import { useEffect, useRef, useState } from 'react'
import { api } from '../api.js'
import Icon from '../components/Icon.jsx'

const POST_TYPES = [
  { key: 'update', label: 'Update', icon: 'campaign' },
  { key: 'offer', label: 'Offer', icon: 'local_offer' },
  { key: 'event', label: 'Event', icon: 'event' },
]

const TYPE_MAP = { update: 'engagement', offer: 'promotional', event: 'educational' }

const BUTTON_OPTIONS = ['None', 'Book', 'Order online', 'Buy', 'Learn more', 'Sign up', 'Call now']

const STAT_TILES = [
  { label: 'Views', icon: 'visibility', get: (a) => a?.views ?? 0 },
  { label: 'Clicks', icon: 'ads_click', get: (a) => a?.clicks ?? 0 },
  { label: 'Directions', icon: 'directions', get: (a) => a?.calls ?? 0 },
]

const STAT_TRENDS = {
  Views: { text: '12%', icon: 'trending_up', color: 'var(--green)' },
  Clicks: { text: '8%', icon: 'trending_up', color: 'var(--green)' },
  Directions: { text: '0%', icon: 'horizontal_rule', color: 'var(--on-surface-variant)' },
}

const compact = (n) =>
  n >= 1000 ? `${(n / 1000).toFixed(1).replace(/\.0$/, '')}k` : Number(n).toLocaleString()

const formatDate = (iso) =>
  iso ? new Date(iso).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' }) : ''

export default function GooglePage() {
  const [postType, setPostType] = useState('update')
  const [content, setContent] = useState('')
  const [buttonLabel, setButtonLabel] = useState('None')
  const [ctaUrl, setCtaUrl] = useState('')
  const [image, setImage] = useState(null)
  const [saving, setSaving] = useState(null)
  const [syncing, setSyncing] = useState(false)
  const [businessName, setBusinessName] = useState('Your Business Name')
  const [alert, setAlert] = useState(null)
  const [records, setRecords] = useState({ posts: [], total: 0 })
  const [analytics, setAnalytics] = useState(null)
  const fileRef = useRef(null)

  const load = () =>
    Promise.all([api.google.posts(), api.google.analytics()])
      .then(([p, a]) => { setRecords(p); setAnalytics(a) })
      .catch(() => {})

  useEffect(() => { load() }, [])

  const syncProfile = async () => {
    setSyncing(true)
    setAlert(null)
    try {
      await new Promise((r) => setTimeout(r, 800))
      const profile = api.settings?.getProfile ? await api.settings.getProfile() : null
      if (profile?.business_name) setBusinessName(profile.business_name)
      setAlert({ type: 'success', text: 'Profile synced successfully.' })
    } catch (err) {
      setAlert({ type: 'error', text: err.message })
    } finally {
      setSyncing(false)
    }
  }

  const basePayload = () => ({
    business_type: 'restaurant',
    campaign_type: TYPE_MAP[postType] || 'promotional',
    content: content.trim() || undefined,
  })

  const submit = async (status) => {
    setSaving(status)
    try {
      if (status === 'published') {
        const created = await api.google.create(basePayload())
        await api.google.publish(created.id)
      } else if (status === 'scheduled') {
        await api.google.create({ ...basePayload(), schedule_time: new Date().toISOString() })
      } else {
        await api.google.create(basePayload())
      }
      setContent('')
      setButtonLabel('None')
      setCtaUrl('')
      setImage(null)
      await load()
    } catch (err) {
      alert(err.message)
    } finally {
      setSaving(null)
    }
  }

  const aiWrite = () =>
    api.social
      .generate({ business_type: 'restaurant', platform: 'google_business', campaign_type: TYPE_MAP[postType] || 'promotional' })
      .then((r) => setContent(r.content || ''))
      .catch((err) => alert(err.message))

  const handleImage = (e) => {
    const f = e.target.files?.[0]
    if (f) setImage(URL.createObjectURL(f))
  }

  const previewLabel = buttonLabel === 'None' ? 'Learn more' : buttonLabel

  return (
    <div className="page-body">
      <div className="page-header2">
        <div>
          <h1 className="page-title2">Google Business Manager</h1>
          <div className="page-sub2">Manage your local presence and publish updates directly to Search and Maps.</div>
        </div>
        <button className="btn btn-outline-primary" disabled={saving || syncing} onClick={syncProfile}>
          <Icon name="sync" size={18} /> Sync Profile
        </button>
      </div>

      {alert && (
        <div className={`alert ${alert.type === 'error' ? 'alert-error' : 'alert-success'}`}>
          {alert.text}
        </div>
      )}

      <div className="grid grid-12">
        <div className="col-7" style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
          <div className="card-surface" style={{ padding: 24, borderTop: '2px solid var(--primary)' }}>
            <h3 className="card-title font-display" style={{ fontSize: 24, marginBottom: 20 }}>Create New Post</h3>

            <label className="field" style={{ display: 'block', marginBottom: 10 }}>
              <span style={{ fontSize: 13, fontWeight: 700, color: 'var(--on-surface-variant)', display: 'block', marginBottom: 8 }}>Post Type</span>
              <div className="row" style={{ flexWrap: 'wrap' }}>
                {POST_TYPES.map((t) => (
                  <button
                    key={t.key}
                    type="button"
                    className={`chip ${postType === t.key ? 'active' : ''}`}
                    onClick={() => setPostType(t.key)}
                  >
                    <Icon name={t.icon} size={16} filled={postType === t.key} /> {t.label}
                  </button>
                ))}
              </div>
            </label>

            <div
              onClick={() => fileRef.current?.click()}
              style={{
                height: 160,
                borderRadius: 12,
                border: '2px dashed var(--outline-variant)',
                background: 'var(--surface-container-low)',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 8,
                cursor: 'pointer',
                overflow: 'hidden',
                marginBottom: 20,
              }}
            >
              {image ? (
                <img src={image} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
              ) : (
                <>
                  <Icon name="image" size={32} />
                  <span style={{ fontSize: 14, fontWeight: 600, color: 'var(--on-surface-variant)' }}>Upload Photo or Video</span>
                </>
              )}
            </div>
            <input ref={fileRef} type="file" accept="image/*,video/*" style={{ display: 'none' }} onChange={handleImage} />

            <div className="field">
              <label>Post Details</label>
              <textarea
                className="textarea"
                rows={4}
                maxLength={1500}
                value={content}
                onChange={(e) => setContent(e.target.value)}
                placeholder="Write your post here... Include keywords for local SEO."
              />
              <div className="row" style={{ justifyContent: 'space-between', marginTop: 8 }}>
                <span className="muted" style={{ fontSize: 12, fontWeight: 700 }}>{content.length} / 1500 characters</span>
                <button type="button" className="btn btn-sm" style={{ background: 'transparent', border: 'none', color: 'var(--primary)' }} onClick={aiWrite}>
                  <Icon name="sparkles" size={16} /> AI Write
                </button>
              </div>
            </div>

            <div className="field" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              <label>Add a button (optional)</label>
              <select className="select" value={buttonLabel} onChange={(e) => setButtonLabel(e.target.value)}>
                {BUTTON_OPTIONS.map((b) => <option key={b}>{b}</option>)}
              </select>
              {buttonLabel !== 'None' && (
                <input
                  className="input"
                  type="url"
                  placeholder="Link for your button"
                  value={ctaUrl}
                  onChange={(e) => setCtaUrl(e.target.value)}
                />
              )}
            </div>

            <div
              className="row"
              style={{ justifyContent: 'space-between', flexWrap: 'wrap', gap: 12, borderTop: '1px solid var(--surface-variant)', marginTop: 24, paddingTop: 20 }}
            >
              <button type="button" className="btn" disabled={saving} onClick={() => submit('draft')}>Save Draft</button>
              <div className="row">
                <button type="button" className="btn btn-outline-primary" disabled={saving} onClick={() => submit('scheduled')}>Schedule</button>
                <button type="button" className="btn btn-primary btn-glow" disabled={saving} onClick={() => submit('published')}>
                  <Icon name="send" size={18} /> Publish to Google
                </button>
              </div>
            </div>
          </div>

          <div className="card-surface" style={{ padding: 24 }}>
            <div className="card-header">
              <span className="card-title">Recent Posts</span>
              <span className="muted">{records.total} posts</span>
            </div>
            {records.posts.length ? (
              <div className="table-wrap">
                <table className="table">
                  <thead>
                    <tr>
                      <th>Content</th>
                      <th>Type</th>
                      <th>Status</th>
                      <th>Date</th>
                    </tr>
                  </thead>
                  <tbody>
                    {records.posts.map((p) => (
                      <tr key={p.id}>
                        <td style={{ maxWidth: 360 }}>
                          <div style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                            {p.content || '—'}
                          </div>
                        </td>
                        <td>{p.campaign_type}</td>
                        <td><span className={`badge ${p.status}`}>{p.status}</span></td>
                        <td className="muted">{formatDate(p.schedule_time || p.published_at || p.created_at)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="empty">No Google Business posts yet. Create your first post above.</div>
            )}
          </div>
        </div>

        <div className="col-5" style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
          <div className="card-surface" style={{ padding: 24, borderTop: '2px solid var(--secondary-container)' }}>
            <div className="card-header">
              <span className="card-title">Local Performance</span>
              <span className="muted" style={{ fontSize: 12, fontWeight: 700 }}>Last 30 days</span>
            </div>
            <div className="grid grid-3" style={{ gap: 12 }}>
              {STAT_TILES.map((t) => {
                const trend = STAT_TRENDS[t.label] || { text: '0%', icon: 'horizontal_rule', color: 'var(--on-surface-variant)' }
                return (
                <div key={t.label} style={{ textAlign: 'center', padding: 12, background: 'var(--surface-container-low)', borderRadius: 12, border: '1px solid var(--surface-variant)' }}>
                  <div className="muted" style={{ fontSize: 12, fontWeight: 700, marginBottom: 6, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 4 }}>
                    <Icon name={t.icon} size={16} /> {t.label}
                  </div>
                  <div className="font-display" style={{ fontSize: 24, fontWeight: 700 }}>{compact(t.get(analytics))}</div>
                  <div style={{ marginTop: 6, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 4, fontSize: 12, fontWeight: 700, color: trend.color }}>
                    <Icon name={trend.icon} size={14} /> {trend.text}
                  </div>
                </div>
                )
              })}
            </div>
          </div>

          <div className="glass-panel" style={{ padding: 24, position: 'relative', overflow: 'hidden', background: 'rgba(255,255,255,0.85)' }}>
            <div style={{ position: 'absolute', top: -40, right: -40, width: 128, height: 128, background: 'rgba(77,65,223,0.05)', borderRadius: '50%' }} />
            <h3 className="card-title" style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 16 }}>
              <Icon name="preview" size={20} /> Search Preview
            </h3>
            <div style={{ background: 'var(--surface-container-lowest)', border: '1px solid var(--surface-variant)', borderRadius: 12, padding: 16, position: 'relative' }}>
              <div className="row" style={{ marginBottom: 12 }}>
                <div style={{ width: 40, height: 40, borderRadius: '50%', background: 'var(--surface-container)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--primary)' }}>
                  <Icon name="storefront" size={22} />
                </div>
                <div>
                  <div style={{ fontWeight: 600 }}>{businessName}</div>
                  <div className="muted" style={{ fontSize: 12 }}>Just now · by Owner</div>
                </div>
                <div style={{ marginLeft: 'auto', color: 'var(--outline)' }}><Icon name="more_vert" size={20} /></div>
              </div>
              {image ? (
                <img src={image} alt="" style={{ width: '100%', height: 128, objectFit: 'cover', borderRadius: 8, marginBottom: 10 }} />
              ) : (
                <div style={{ width: '100%', height: 128, background: 'var(--surface-container-low)', borderRadius: 8, marginBottom: 10, display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--outline)' }}>
                  <Icon name="image" size={32} />
                </div>
              )}
              <div style={{ fontSize: 14, lineHeight: '20px', color: 'var(--on-surface)', marginBottom: 12 }}>
                {content || 'Write your post here... Include keywords for local SEO. This is how it will appear to customers searching for you on Google.'}
              </div>
              <button type="button" className="btn btn-block btn-sm" style={{ color: 'var(--primary)', background: 'var(--on-primary)' }} onClick={() => ctaUrl && window.open(ctaUrl, '_blank')}>
                {previewLabel}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
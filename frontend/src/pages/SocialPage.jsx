import { useEffect, useRef, useState } from 'react'
import { api } from '../api.js'
import Icon from '../components/Icon.jsx'

const PLATFORMS = [
  { label: 'Facebook', value: 'facebook', icon: 'qr_code_2' },
  { label: 'Instagram', value: 'instagram', icon: 'photo_camera' },
]

const BUSINESS_TYPES = [
  { label: 'Local Retail', value: 'shop' },
  { label: 'Service Business', value: 'clinic' },
  { label: 'Restaurant', value: 'restaurant' },
  { label: 'Gym / Fitness', value: 'gym' },
]

const CAMPAIGN_TYPES = [
  { label: 'Awareness', value: 'promotional' },
  { label: 'Engagement', value: 'engagement' },
  { label: 'Conversion', value: 'brand_story' },
]

const SUGGESTED_HASHTAGS = ['#LocalBusiness', '#ShopLocal', '#CommunityFirst']

const HASHTAG_BANK = [
  '#LocalBusiness', '#ShopLocal', '#CommunityFirst', '#SmallBizSaturday',
  '#SupportLocal', '#HiddenGem', '#LocalEats', '#ShopSmall', '#FamilyOwned', '#FreshFinds',
]

const rerollSuggested = () => {
  let seed = (Date.now() ^ (Math.random() * 0xffffffff)) >>> 0
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0
    return seed / 4294967296
  }
  const pool = [...HASHTAG_BANK]
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1))
    ;[pool[i], pool[j]] = [pool[j], pool[i]]
  }
  return pool.slice(0, 3)
}

const formatDate = (iso) => {
  if (!iso) return ''
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return ''
  return d.toLocaleString('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })
}

const formatReach = (n) => {
  if (!n) return '0'
  if (n >= 1000) return `${(n / 1000).toFixed(1)}k`
  return String(n)
}

export default function SocialPage() {
  const [activePlatform, setActivePlatform] = useState('facebook')
  const [businessType, setBusinessType] = useState('shop')
  const [campaignType, setCampaignType] = useState('promotional')
  const [content, setContent] = useState('')
  const [scheduleTime, setScheduleTime] = useState('')
  const [suggestedHashtags, setSuggestedHashtags] = useState(SUGGESTED_HASHTAGS)
  const [media, setMedia] = useState([])
  const fileInputRef = useRef(null)
  const [selectedHashtags, setSelectedHashtags] = useState([])
  const [customHashtag, setCustomHashtag] = useState('')
  const [customMode, setCustomMode] = useState(false)
  const [generating, setGenerating] = useState(false)
  const [busy, setBusy] = useState(false)
  const [postsData, setPostsData] = useState({ posts: [], counts: {}, total: 0 })
  const [performance, setPerformance] = useState(null)
  const [statusFilter, setStatusFilter] = useState('all')
  const [success, setSuccess] = useState('')
  const [error, setError] = useState('')
  const [businessName, setBusinessName] = useState('LocalAI Business')

  useEffect(() => {
    api.settings
      .get()
      .then((s) => s?.business_name && setBusinessName(s.business_name))
      .catch(() => {})
  }, [])

  const loadPosts = () =>
    api.social
      .posts({ platform: activePlatform, status: statusFilter })
      .then(setPostsData)
      .catch((e) => setError(e.message || 'Failed to load posts'))

  const loadPerformance = () =>
    api.social
      .performance()
      .then(setPerformance)
      .catch(() => setPerformance(null))

  useEffect(() => { loadPosts() }, [activePlatform, statusFilter])
  useEffect(() => { loadPerformance() }, [])

  const generate = async () => {
    setGenerating(true)
    setError('')
    try {
      const res = await api.social.generate({
        business_type: businessType,
        platform: activePlatform,
        campaign_type: campaignType,
      })
      setContent(res.content || '')
    } catch (e) {
      setError(e.message || 'Failed to generate post')
    } finally {
      setGenerating(false)
    }
  }

  const toggleHashtag = (tag) => {
    setSelectedHashtags((prev) =>
      prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag]
    )
  }

  const addCustom = () => {
    const tag = customHashtag.trim()
    if (!tag) return
    const normalized = tag.startsWith('#') ? tag : `#${tag}`
    if (!selectedHashtags.includes(normalized)) {
      setSelectedHashtags((prev) => [...prev, normalized])
    }
    setCustomHashtag('')
    setCustomMode(false)
  }

  const rerollHashtags = () => {
    setSuggestedHashtags(rerollSuggested())
  }

  const addMedia = (files) => {
    const picks = Array.from(files || []).slice(0, 10)
    if (!picks.length) return
    const items = picks.map((f) => ({
      file: f,
      url: URL.createObjectURL(f),
      type: f.type && f.type.startsWith('video/') ? 'video' : 'image',
    }))
    setMedia((prev) => [...prev, ...items])
  }

  const removeMedia = (url) => {
    setMedia((prev) => prev.filter((m) => m.url !== url))
    URL.revokeObjectURL(url)
  }

  const handleSchedule = () => {
    if (!scheduleTime) {
      setError('Please select a date and time before scheduling your post.')
      return
    }
    savePost('schedule')
  }

  const hashtagString = selectedHashtags.join(' ')

  const savePost = async (mode) => {
    if (!content) {
      setError('Please write some content for your post.')
      return
    }
    setBusy(true)
    setError('')
    setSuccess('')
    try {
      const payload = {
        platform: activePlatform,
        content,
        campaign_type: campaignType,
        business_type: businessType,
        hashtags: hashtagString,
        schedule_time: mode === 'schedule' && scheduleTime ? scheduleTime : null,
      }
      const created = await api.social.createPost(payload)
      if (mode === 'schedule' && scheduleTime && created.id) {
        await api.social.schedule(created.id, { schedule_time: scheduleTime })
      }
      setSuccess(mode === 'schedule' ? 'Post scheduled successfully.' : 'Post saved as draft.')
      setContent('')
      setScheduleTime('')
      setSelectedHashtags([])
      await loadPosts()
      await loadPerformance()
    } catch (e) {
      setError(e.message || 'Failed to save post')
    } finally {
      setBusy(false)
    }
  }

  const topPlatform = (() => {
    if (!performance || !performance.platform_breakdown) return null
    const entries = Object.entries(performance.platform_breakdown)
    if (!entries.length) return null
    return entries.sort((a, b) => (b[1].reach || 0) - (a[1].reach || 0))[0]
  })()

  const platformMeta = PLATFORMS.find((p) => p.value === activePlatform) || PLATFORMS[0]

  return (
    <div className="page-body">
      <div className="page-header2">
        <div>
          <h1 className="page-title2">Social Media Channels</h1>
          <p className="page-sub2">Manage and orchestrate your Facebook and Instagram presence.</p>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 16, background: 'var(--surface)', padding: 6, borderRadius: 999, border: '1px solid var(--outline-variant)', boxShadow: 'var(--shadow)' }}>
          <div style={{ display: 'flex', gap: 4 }}>
            {PLATFORMS.map((p) => (
              <button
                key={p.value}
                className={`chip ${activePlatform === p.value ? 'active' : ''}`}
                onClick={() => { setActivePlatform(p.value); setStatusFilter('all') }}
              >
                <Icon name={p.icon} size={15} /> {p.label}
              </button>
            ))}
          </div>
          <div style={{ width: 1, height: 24, background: 'var(--outline-variant)' }} />
          <select className="select" value={businessType} onChange={(e) => setBusinessType(e.target.value)} style={{ width: 160, border: 'none', background: 'transparent' }}>
            {BUSINESS_TYPES.map((b) => (
              <option key={b.value} value={b.value}>{b.label}</option>
            ))}
          </select>
          <div style={{ width: 1, height: 24, background: 'var(--outline-variant)' }} />
          <select className="select" value={campaignType} onChange={(e) => setCampaignType(e.target.value)} style={{ width: 150, border: 'none', background: 'transparent' }}>
            {CAMPAIGN_TYPES.map((c) => (
              <option key={c.value} value={c.value}>{c.label}</option>
            ))}
          </select>
        </div>
      </div>

      {success && <div className="alert alert-success">{success}</div>}
      {error && <div className="alert alert-error">{error}</div>}

      <div className="grid-12">
        <div className="col-7">
          <div className="glass-panel" style={{ padding: 24, borderTop: '2px solid var(--primary)', marginBottom: 24 }}>
            <div className="card-header">
              <h2 className="card-title">Create Post</h2>
              <button className="btn" style={{ background: 'rgba(77,65,223,0.1)', color: 'var(--primary)', border: 'none' }} onClick={generate} disabled={generating}>
                <Icon name="magic_button" size={18} />
                {generating ? 'Generating...' : 'AI Generate'}
              </button>
            </div>

            <textarea
              className="textarea"
              style={{ minHeight: 150, resize: 'none', boxShadow: 'inset 0 2px 6px rgba(0,0,0,0.04)' }}
              placeholder="What do you want to share with your local community?"
              value={content}
              onChange={(e) => setContent(e.target.value)}
            />

            <input
              ref={fileInputRef}
              type="file"
              accept="image/*,video/*"
              multiple
              style={{ display: 'none' }}
              onChange={(e) => {
                addMedia(e.target.files)
                e.target.value = ''
              }}
            />
            <div
              style={{ border: '2px dashed var(--outline-variant)', borderRadius: 10, padding: 24, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', background: 'var(--surface-container-lowest)', cursor: 'pointer', margin: '16px 0' }}
              onClick={() => fileInputRef.current?.click()}
              onDragOver={(e) => e.preventDefault()}
              onDragEnter={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault()
                addMedia(e.dataTransfer.files)
              }}
            >
              <Icon name="image" size={36} />
              <p style={{ margin: '8px 0 0', fontWeight: 600, fontSize: 13 }}>Drag &amp; drop images or videos</p>
              <p style={{ margin: '4px 0 0', fontSize: 12, color: 'var(--outline)' }}>Click to browse – supports multi-file upload for carousels</p>
            </div>

            {media.length > 0 && (
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 10, marginBottom: 16 }}>
                {media.map((m) => (
                  <div key={m.url} style={{ position: 'relative', borderRadius: 8, overflow: 'hidden', aspectRatio: '1 / 1', border: '1px solid var(--outline-variant)', background: 'var(--surface-container)' }}>
                    {m.type === 'video' ? (
                      <video src={m.url} style={{ width: '100%', height: '100%', objectFit: 'cover' }} muted />
                    ) : (
                      <img src={m.url} alt="attachment preview" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                    )}
                    <button
                      onClick={() => removeMedia(m.url)}
                      title="Remove"
                      style={{ position: 'absolute', top: 4, right: 4, width: 22, height: 22, borderRadius: '50%', border: 'none', background: 'rgba(0,0,0,0.6)', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', padding: 0 }}
                    >
                      <Icon name="close" size={14} />
                    </button>
                  </div>
                ))}
              </div>
            )}

            <div style={{ background: 'var(--surface)', padding: 16, borderRadius: 10, border: '1px solid var(--outline-variant)' }}>
              <div className="row" style={{ justifyContent: 'space-between', marginBottom: 8 }}>
                <h3 style={{ margin: 0, fontSize: 14, fontWeight: 600 }}>Suggested Hashtags</h3>
                <button className="chip" style={{ border: 'none', background: 'rgba(77,65,223,0.1)', color: 'var(--primary)', padding: '6px 8px' }} onClick={rerollHashtags} title="Reroll suggested hashtags">
                  <Icon name="refresh" size={16} />
                </button>
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                {suggestedHashtags.map((t) => (
                  <button
                    key={t}
                    className={`chip ${selectedHashtags.includes(t) ? 'active' : ''}`}
                    style={selectedHashtags.includes(t) ? undefined : { background: 'rgba(77,65,223,0.1)', color: 'var(--primary)', border: 'none' }}
                    onClick={() => toggleHashtag(t)}
                  >
                    {t}
                  </button>
                ))}
                {customMode ? (
                  <span style={{ display: 'inline-flex', gap: 4, alignItems: 'center' }}>
                    <input
                      className="input"
                      value={customHashtag}
                      onChange={(e) => setCustomHashtag(e.target.value)}
                      onKeyDown={(e) => { if (e.key === 'Enter') addCustom() }}
                      placeholder="#custom"
                      style={{ width: 120, padding: '4px 10px', fontSize: 13 }}
                      autoFocus
                    />
                    <button className="btn btn-sm btn-primary" onClick={addCustom} style={{ padding: '4px 12px' }}>Add</button>
                  </span>
                ) : (
                  <button className="chip" onClick={() => setCustomMode(true)}>
                    <Icon name="plus" size={14} /> Add Custom
                  </button>
                )}
              </div>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: 12, justifyContent: 'flex-end', marginTop: 24 }}>
              <div className="field" style={{ marginBottom: 0, width: 240 }}>
                <input
                  type="datetime-local"
                  className="input"
                  value={scheduleTime}
                  onChange={(e) => setScheduleTime(e.target.value)}
                />
              </div>
              <button className="btn" onClick={() => savePost('draft')} disabled={busy}>
                Save Draft
              </button>
              <button className="btn btn-primary" onClick={handleSchedule} disabled={busy}>
                {busy ? 'Saving...' : 'Schedule Post'}
              </button>
            </div>
          </div>

          <div className="glass-panel" style={{ padding: 24 }}>
            <div className="card-header">
              <h2 className="card-title">Recent Posts</h2>
              <span className="muted">{postsData.total} posts</span>
            </div>
            <div className="row" style={{ marginBottom: 12, gap: 6 }}>
              {[
                { label: 'All', value: 'all' },
                { label: 'Draft', value: 'draft' },
                { label: 'Scheduled', value: 'scheduled' },
                { label: 'Published', value: 'published' },
              ].map((f) => (
                <button
                  key={f.value}
                  className={`btn btn-sm ${statusFilter === f.value ? 'btn-primary' : ''}`}
                  onClick={() => setStatusFilter(f.value)}
                >
                  {f.label} {f.value !== 'all' ? `(${postsData.counts?.[f.value] || 0})` : ''}
                </button>
              ))}
            </div>
            {postsData.posts.length ? (
              <div className="table-wrap">
                <table className="table">
                  <thead>
                    <tr>
                      <th>Post</th>
                      <th>Platform</th>
                      <th>Date</th>
                      <th>Engagement</th>
                    </tr>
                  </thead>
                  <tbody>
                    {postsData.posts.map((p) => {
                      const pl = PLATFORMS.find((x) => x.value === p.platform)
                      const eng = p.engagement || {}
                      const bars = [eng.likes || 0, eng.comments || 0, eng.shares || 0, eng.reach || 0]
                      const max = Math.max(...bars, 1)
                      const heights = bars.map((b) => Math.round((b / max) * 90) + 10)
                      return (
                        <tr key={p.id}>
                          <td style={{ fontWeight: 600, maxWidth: 260 }}>
                            <div style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{p.content}</div>
                          </td>
                          <td>
                            <span className="platform-chip">
                              <Icon name={pl?.icon || p.platform} size={18} filled style={{ color: pl?.value === 'facebook' ? 'var(--primary)' : 'var(--secondary)' }} /> {p.platform_name}
                            </span>
                          </td>
                          <td className="muted">{formatDate(p.created_at)}</td>
                          <td>
                            <div className="row" style={{ gap: 8 }}>
                              <div style={{ width: 96, height: 24, background: 'var(--surface-container)', borderRadius: 999, overflow: 'hidden', display: 'flex', alignItems: 'flex-end', padding: '0 2px' }}>
                                {heights.map((h, i) => (
                                  <div
                                    key={i}
                                    style={{
                                      flex: 1,
                                      height: `${h}%`,
                                      background: pl?.value === 'instagram' ? 'var(--secondary)' : 'var(--primary)',
                                      borderRadius: '2px 2px 0 0',
                                      margin: '0 1px',
                                      minWidth: 0,
                                    }}
                                  />
                                ))}
                              </div>
                              <span className="muted" style={{ fontSize: 12, whiteSpace: 'nowrap' }}>{formatReach(eng.reach)}</span>
                            </div>
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="empty">No posts yet. Create your first post.</div>
            )}
          </div>
        </div>

        <div className="col-5">
          <div className="grid-2" style={{ gap: 16 }}>
            <div className="card" style={{ padding: 16, borderTop: '2px solid var(--secondary)', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8, color: 'var(--secondary)' }}>
                <Icon name="trending_up" size={20} />
                <span style={{ fontSize: 14, fontWeight: 600 }}>Top Performing</span>
              </div>
              <p className="muted" style={{ fontSize: 13, margin: '0 0 8px' }}>
                {topPlatform ? topPlatform[1].name || topPlatform[0] : 'No published posts yet'}
              </p>
              <div style={{ fontFamily: "'Space Grotesk', sans-serif", fontSize: 24, fontWeight: 700 }}>
                {topPlatform ? `${formatReach(topPlatform[1].reach)} ` : '-- '}
                <span style={{ fontSize: 13, fontWeight: 400, color: 'var(--outline)' }}>Reach</span>
              </div>
            </div>
            <div className="card" style={{ padding: 16, borderTop: '2px solid var(--primary)', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8, color: 'var(--primary)' }}>
                <Icon name="schedule" size={20} />
                <span style={{ fontSize: 14, fontWeight: 600 }}>Best Time</span>
              </div>
              <p className="muted" style={{ fontSize: 13, margin: '0 0 8px' }}>Based on last 30 days</p>
              <div style={{ fontFamily: "'Space Grotesk', sans-serif", fontSize: 24, fontWeight: 700 }}>Thu 6PM</div>
            </div>
          </div>

          <div className="glass-panel" style={{ padding: 24, marginTop: 24 }}>
            <h2 className="card-title" style={{ marginBottom: 16 }}>Live Preview</h2>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
              {/* Facebook Feed Preview */}
              <div style={{ background: '#fff', borderRadius: 10, border: '1px solid var(--outline-variant)', boxShadow: 'var(--shadow)', overflow: 'hidden' }}>
                <div style={{ padding: 12, display: 'flex', alignItems: 'center', gap: 8, borderBottom: '1px solid var(--outline-variant)', background: '#fff' }}>
                  <Icon name="qr_code_2" size={18} style={{ color: 'var(--primary)' }} />
                  <span style={{ fontSize: 12, fontWeight: 600, color: 'var(--on-surface-variant)' }}>Facebook Feed</span>
                </div>
                <div style={{ padding: 16 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 12 }}>
                    <div style={{ width: 40, height: 40, borderRadius: '50%', background: 'var(--surface-container)', display: 'flex', alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}>
                      <Icon name="storefront" size={20} style={{ color: 'var(--primary)' }} />
                    </div>
                    <div>
                      <div style={{ fontSize: 13, fontWeight: 700, color: '#1a1a1a' }}>{businessName}</div>
                      <div style={{ fontSize: 11, color: '#65676b' }}>Sponsored · Just now</div>
                    </div>
                  </div>
                  <p style={{ margin: '0 0 12px', fontSize: 14, lineHeight: 1.5, color: '#1a1a1a', whiteSpace: 'pre-wrap', wordBreak: 'break-word' }}>
                    {content || 'Your post content will appear here after you write or generate it.'}
                  </p>
                  {selectedHashtags.length > 0 && (
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 12 }}>
                      {selectedHashtags.map((t) => (
                        <span key={t} style={{ fontSize: 12, color: 'var(--primary)', fontWeight: 600 }}>{t}</span>
                      ))}
                    </div>
                  )}
                  {media.length > 0 ? (
                    <div style={{ display: 'grid', gridTemplateColumns: media.length > 1 ? '1fr 1fr' : '1fr', gap: 4, borderRadius: 8, overflow: 'hidden', marginBottom: 12 }}>
                      {media.slice(0, 2).map((m) =>
                        m.type === 'video' ? (
                          <video key={m.url} src={m.url} style={{ width: '100%', aspectRatio: '1/1', objectFit: 'cover' }} muted />
                        ) : (
                          <img key={m.url} src={m.url} alt="" style={{ width: '100%', aspectRatio: '1/1', objectFit: 'cover' }} />
                        )
                      )}
                    </div>
                  ) : (
                    <div style={{ height: 160, background: 'var(--surface-container-high)', borderRadius: 8, display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--outline)', fontSize: 13, marginBottom: 12 }}>
                      <Icon name="image" size={24} /> <span style={{ marginLeft: 8 }}>No media attached</span>
                    </div>
                  )}
                  <div style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 0', borderTop: '1px solid rgba(0,0,0,0.08)' }}>
                    {['favorite', 'chat_bubble', 'share'].map((ic) => (
                      <span key={ic} style={{ display: 'flex', alignItems: 'center', gap: 4, fontSize: 13, color: '#65676b' }}>
                        <Icon name={ic} size={16} /> <span>{['Like', 'Comment', 'Share'][['favorite', 'chat_bubble', 'share'].indexOf(ic)]}</span>
                      </span>
                    ))}
                  </div>
                </div>
              </div>

              {/* Instagram Post Preview */}
              <div style={{ background: '#fff', borderRadius: 10, border: '1px solid var(--outline-variant)', boxShadow: 'var(--shadow)', overflow: 'hidden', width: '80%', margin: '0 auto' }}>
                <div style={{ padding: 12, display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderBottom: '1px solid var(--outline-variant)', background: '#fff' }}>
                  <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <Icon name="photo_camera" size={18} style={{ color: 'var(--secondary)' }} />
                    <span style={{ fontSize: 12, fontWeight: 600, color: 'var(--on-surface-variant)' }}>Instagram Post</span>
                  </span>
                  <Icon name="more_horiz" size={16} />
                </div>
                <div style={{ padding: 12, display: 'flex', alignItems: 'center', gap: 8 }}>
                  <div style={{ width: 32, height: 32, borderRadius: '50%', background: 'var(--surface-container)', display: 'flex', alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}>
                    <Icon name="storefront" size={16} style={{ color: 'var(--secondary)' }} />
                  </div>
                  <div style={{ fontSize: 13, fontWeight: 600, color: '#1a1a1a' }}>{businessName}</div>
                </div>
                {media.length > 0 ? (
                  <div style={{ width: '100%', aspectRatio: '1 / 1', overflow: 'hidden' }}>
                    {media[0].type === 'video' ? (
                      <video src={media[0].url} style={{ width: '100%', height: '100%', objectFit: 'cover' }} muted />
                    ) : (
                      <img src={media[0].url} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                    )}
                  </div>
                ) : (
                  <div style={{ width: '100%', aspectRatio: '1 / 1', background: 'var(--surface-container-high)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--outline)', fontSize: 13 }}>
                    <Icon name="image" size={30} />
                  </div>
                )}
                <div style={{ padding: 12 }}>
                  <div style={{ display: 'flex', gap: 14, marginBottom: 8 }}>
                    <Icon name="favorite" size={18} style={{ color: '#1a1a1a' }} />
                    <Icon name="chat_bubble" size={18} style={{ color: '#1a1a1a' }} />
                    <Icon name="send" size={18} style={{ color: '#1a1a1a' }} />
                  </div>
                  <p style={{ margin: '0 0 4px', fontSize: 13, lineHeight: 1.5, color: '#1a1a1a', whiteSpace: 'pre-wrap', wordBreak: 'break-word' }}>
                    {content || 'Your post content will appear here after you write or generate it.'}
                  </p>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 4 }}>
                    {selectedHashtags.map((t) => (
                      <span key={t} style={{ fontSize: 12, color: 'var(--secondary)', fontWeight: 600 }}>{t}</span>
                    ))}
                  </div>
                </div>
              </div>
              <p className="muted" style={{ textAlign: 'center', fontSize: 12, margin: 0 }}>Preview for {platformMeta.label}</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
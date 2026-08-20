import { useEffect, useRef, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { api } from '../api.js'
import Icon from '../components/Icon.jsx'
import MediaEditor from '../components/MediaEditor.jsx'

const PLATFORMS = [
  { label: 'Facebook', value: 'facebook' },
  { label: 'Instagram', value: 'instagram' },
  { label: 'Google', value: 'google_business' },
]

const BUSINESS_TYPES = [
  { label: 'Restaurant', value: 'restaurant' },
  { label: 'Gym / Fitness', value: 'gym' },
  { label: 'Retail Shop', value: 'shop' },
  { label: 'Clinic / Healthcare', value: 'clinic' },
]

const TONES = [
  { label: 'Promotional & Exciting', value: 'promotional' },
  { label: 'Educational & Informative', value: 'educational' },
  { label: 'Professional & Trustworthy', value: 'brand_story' },
]

const POSITIVE = ['great', 'amazing', 'excellent', 'love', 'best', 'new', 'offer', 'save', 'special', 'welcome', 'delicious', 'fresh', 'limited', 'free', 'boost', 'happy', 'favorite', 'super']
const NEGATIVE = ['bad', 'worst', 'expensive', 'fail', 'damage', 'closed', 'sorry', 'problem', 'delay', 'error', 'poor', 'slow', 'lack', 'waste']

function computeMetrics(content) {
  const trimmed = content.trim()
  const words = trimmed ? trimmed.split(/\s+/).length : 0
  const chars = content.length
  const seconds = Math.max(0, Math.round((words / 200) * 60))
  const readTime = seconds < 60 ? `${seconds}s` : `${Math.floor(seconds / 60)}m ${seconds % 60}s`
  return { words, chars, readTime }
}

function computeSentiment(content) {
  const text = content.toLowerCase()
  if (!text.trim()) return null
  const tokens = text.match(/[a-z']+/g) || []
  const pos = tokens.filter((t) => POSITIVE.includes(t)).length
  const neg = tokens.filter((t) => NEGATIVE.includes(t)).length
  const score = tokens.length ? (pos - neg) / tokens.length : 0
  const label = score > 0.02 ? 'Positive' : score < -0.02 ? 'Negative' : 'Neutral'
  return { score: score.toFixed(2), label }
}

export default function CreateCampaignPage() {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const editId = searchParams.get('edit')
  const [editing, setEditing] = useState(null)
  const [loadingEdit, setLoadingEdit] = useState(false)
  const [name, setName] = useState('')
  const [businessType, setBusinessType] = useState('restaurant')
  const [platform, setPlatform] = useState('facebook')
  const [tone, setTone] = useState('promotional')
  const [scheduleTime, setScheduleTime] = useState('')
  const [content, setContent] = useState('')
  const [generating, setGenerating] = useState(false)
  const [perfecting, setPerfecting] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [media, setMedia] = useState([])
  const [busy, setBusy] = useState(false)
  const [success, setSuccess] = useState('')
  const [error, setError] = useState('')
  const [dragOver, setDragOver] = useState(false)
  const [editorSrc, setEditorSrc] = useState(null)
  const [editorIndex, setEditorIndex] = useState(-1)
  const fileInputRef = useRef(null)

  useEffect(() => {
    if (!editId) return
    setLoadingEdit(true)
    api.campaigns.get(editId)
      .then((c) => {
        setEditing(c)
        setName(c.name || '')
        setBusinessType(c.business_type || 'restaurant')
        setPlatform(c.platform || 'facebook')
        setTone(c.type || 'promotional')
        setContent(c.content || '')
        setScheduleTime(c.schedule_time || '')
        setMedia(c.media_urls || [])
        window.scrollTo({ top: 0 })
      })
      .catch((e) => setError(e.message || 'Failed to load campaign'))
      .finally(() => setLoadingEdit(false))
  }, [editId])

  const metrics = computeMetrics(content)
  const sentiment = computeSentiment(content)

  const generate = async () => {
    setGenerating(true)
    setError('')
    try {
      const res = await api.social.generate({
        business_type: businessType,
        platform,
        campaign_type: tone,
      })
      setContent(res.content || '')
    } catch (e) {
      setError(e.message || 'Failed to generate copy')
    } finally {
      setGenerating(false)
    }
  }

  const perfect = async () => {
    if (!content.trim()) {
      setError('Generate some content first, then click Perfect.')
      return
    }
    setPerfecting(true)
    setError('')
    try {
      const res = await api.social.perfect({
        content,
        business_type: businessType,
        platform,
        campaign_type: tone,
      })
      setContent(res.content || content)
      setSuccess('Copy polished successfully.')
    } catch (e) {
      setError(e.message || 'Failed to polish copy')
    } finally {
      setPerfecting(false)
    }
  }

  const doUpload = async (files) => {
    const list = Array.from(files || [])
    if (!list.length) return
    setUploading(true)
    setError('')
    try {
      const res = await api.upload(list)
      const urls = (res.files || []).map((f) => f.url)
      setMedia((prev) => [...prev, ...urls])
      setSuccess('Files attached.')
    } catch (e) {
      setError(e.message || 'Upload failed')
    } finally {
      setUploading(false)
    }
  }

  const removeMedia = (url) => setMedia((prev) => prev.filter((u) => u !== url))

  const submit = async (status) => {
    setError('')
    setSuccess('')
    if (!name) {
      setError('Please provide a campaign name.')
      return
    }
    if (status === 'scheduled' && !scheduleTime) {
      setError('Please pick a schedule date for a scheduled campaign.')
      return
    }
    if (status === 'published' && !content.trim()) {
      setError('Generate or write some content before publishing.')
      return
    }
    setBusy(true)
    try {
      const payload = {
        name,
        business_type: businessType,
        type: tone,
        platform,
        content,
        media_urls: media,
        status,
        schedule_time: status === 'scheduled' ? scheduleTime || null : null,
        metadata:
          status === 'published'
            ? { published_at: new Date().toISOString(), created_via: 'create-campaign' }
            : {},
      }
      if (editing) {
        await api.campaigns.update(editing.id, payload)
        setSuccess(`Campaign "${editing.name}" updated successfully.`)
      } else {
        const saved = await api.campaigns.create(payload)
        setSuccess(`Campaign "${saved.name}" ${status === 'published' ? 'published' : status === 'scheduled' ? 'scheduled' : 'saved as draft'} successfully.`)
      }
      if (status === 'published' || editing) {
        setTimeout(() => navigate('/history'), 900)
        return
      }
      setName('')
      setScheduleTime('')
      setContent('')
      setMedia([])
    } catch (e) {
      setError(e.message || 'Failed to save campaign')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="page-body">
      {editing && (
        <div className="page-header2">
          <div>
            <h1 className="page-title2">Edit Campaign</h1>
            <p className="page-sub2">
              Editing "{editing.name}" — change anything and save.
            </p>
          </div>
          <button className="btn btn-outline-primary" onClick={() => navigate('/history')}>
            <Icon name="arrow_back" size={16} /> Back to History
          </button>
        </div>
      )}

      {loadingEdit && <div className="spinner" />}

      {success && <div className="alert alert-success">{success}</div>}
      {error && <div className="alert alert-error">{error}</div>}

      <div className="grid-12">
        <div className="col-3">
          <div className="glass-panel" style={{ padding: 24 }}>
            <h2 className="card-title" style={{ marginBottom: 16 }}>Setup</h2>

            <div className="field">
              <label>Campaign Name</label>
              <input
                className="input"
                placeholder="e.g. Summer Sale 2026"
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
            </div>

            <div className="field">
              <label>Business Type</label>
              <select className="select" value={businessType} onChange={(e) => setBusinessType(e.target.value)}>
                {BUSINESS_TYPES.map((b) => (
                  <option key={b.value} value={b.value}>{b.label}</option>
                ))}
              </select>
            </div>

            <div className="field">
              <label>Platform</label>
              <div className="row" style={{ flexWrap: 'wrap', gap: 8 }}>
                {PLATFORMS.map((p) => (
                  <button
                    key={p.value}
                    className={`chip ${platform === p.value ? 'active' : ''}`}
                    onClick={() => setPlatform(p.value)}
                  >
                    <Icon name={p.value === 'google_business' ? 'google' : p.value} size={15} />
                    {p.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="field">
              <label>Campaign Tone</label>
              <select className="select" value={tone} onChange={(e) => setTone(e.target.value)}>
                {TONES.map((t) => (
                  <option key={t.value} value={t.value}>{t.label}</option>
                ))}
              </select>
            </div>

            <div className="field" style={{ marginBottom: 0 }}>
              <label>Schedule Date</label>
              <input
                type="datetime-local"
                className="input"
                value={scheduleTime}
                onChange={(e) => setScheduleTime(e.target.value)}
              />
            </div>
          </div>
        </div>

        <div className="col-5">
          <div className="glass-panel" style={{ padding: 24, display: 'flex', flexDirection: 'column', gap: 16, height: '100%' }}>
            <div className="card-header" style={{ marginBottom: 0 }}>
              <h2 className="card-title">Content generation</h2>
              <button className="btn gradient-btn" onClick={generate} disabled={generating}>
                <Icon name="auto_awesome" size={18} />
                {generating ? 'Generating...' : 'Generate AI Copy'}
              </button>
            </div>

            <div
              style={{
                flex: 1,
                display: 'flex',
                flexDirection: 'column',
                border: '1px solid var(--outline-variant)',
                borderRadius: 12,
                overflow: 'hidden',
                background: 'var(--surface-container-lowest)',
              }}
            >
              <div style={{ background: 'var(--surface-container-lowest)', borderBottom: '1px solid var(--outline-variant)', padding: 8, display: 'flex', gap: 4 }}>
                <button className="btn btn-sm" style={{ border: 'none', padding: '6px 8px' }} title="Bold"><Icon name="format_bold" size={20} /></button>
                <button className="btn btn-sm" style={{ border: 'none', padding: '6px 8px' }} title="Italic"><Icon name="format_italic" size={20} /></button>
                <div style={{ width: 1, height: 24, background: 'var(--outline-variant)', margin: 'auto 4px' }} />
                <button className="btn btn-sm" style={{ border: 'none', padding: '6px 8px' }} title="Bulleted list"><Icon name="format_list_bulleted" size={20} /></button>
                <button className="btn btn-sm" style={{ border: 'none', padding: '6px 8px' }} title="Emoji"><Icon name="emoji_emotions" size={20} /></button>
              </div>
              <textarea
                className="textarea"
                style={{ border: 'none', borderRadius: 0, resize: 'none', minHeight: 220, flex: 1, boxShadow: 'none' }}
                placeholder="Describe your offer or let AI write it for you..."
                value={content}
                onChange={(e) => setContent(e.target.value)}
              />
            </div>

            <div
              className="row"
              style={{
                justifyContent: 'space-between',
                background: 'var(--surface-container-lowest)',
                border: '1px solid var(--outline-variant)',
                borderRadius: 10,
                padding: '10px 16px',
              }}
            >
              <div style={{ display: 'flex', gap: 16, fontSize: 13, fontWeight: 600, color: 'var(--on-surface-variant)' }}>
                <span>Words: {metrics.words}</span>
                <span>Chars: {metrics.chars}</span>
                <span>Read Time: {metrics.readTime}</span>
              </div>
              <button
                className="btn btn-sm"
                onClick={perfect}
                disabled={perfecting}
                style={{ cursor: 'pointer', color: 'var(--primary)', fontSize: 13, fontWeight: 700, display: 'inline-flex', alignItems: 'center', gap: 6, border: 'none', background: 'transparent' }}
              >
                <Icon name="spellcheck" size={14} />
                {perfecting ? 'Polishing...' : 'Perfect'}
              </button>
            </div>
          </div>
        </div>

        <div className="col-4">
          <div className="glass-panel" style={{ padding: 16, display: 'flex', flexDirection: 'column', gap: 12, marginBottom: 24 }}>
            <h3 className="card-title" style={{ fontSize: 16, display: 'flex', alignItems: 'center', gap: 8 }}>
              <Icon name="perm_media" size={18} /> Media Attachments
              {media.length > 0 && (
                <span style={{ marginLeft: 'auto', fontSize: 12, fontWeight: 700, color: 'var(--primary)' }}>
                  {media.length} attached
                </span>
              )}
            </h3>

            <input
              ref={fileInputRef}
              type="file"
              multiple
              style={{ display: 'none' }}
              onChange={(e) => { doUpload(e.target.files); e.target.value = '' }}
            />

            <div
              onClick={() => fileInputRef.current?.click()}
              onDragOver={(e) => { e.preventDefault(); setDragOver(true) }}
              onDragLeave={() => setDragOver(false)}
              onDrop={(e) => {
                e.preventDefault()
                setDragOver(false)
                doUpload(e.dataTransfer.files)
              }}
              style={{
                border: `2px dashed ${dragOver ? 'var(--primary)' : 'var(--outline-variant)'}`,
                borderRadius: 12,
                padding: 20,
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                background: dragOver ? 'rgba(77,65,223,0.06)' : 'rgba(255,255,255,0.4)',
                cursor: 'pointer',
                textAlign: 'center',
                transition: 'border-color 0.2s, background 0.2s',
              }}
            >
              <Icon name="cloud_upload" size={32} />
              <p style={{ margin: '8px 0 0', fontSize: 13, color: 'var(--on-surface-variant)' }}>
                {uploading ? 'Uploading...' : <>Drag &amp; Drop files here or <span style={{ color: 'var(--primary)', fontWeight: 600 }}>Browse</span></>}
              </p>
              <p style={{ margin: '4px 0 0', fontSize: 11, color: 'var(--outline)' }}>Images, video, audio, PDFs, docs — anything</p>
            </div>

            {media.length > 0 && (
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                {media.map((url, idx) => {
                  const ext = url.split('.').pop().toLowerCase()
                  const isImage = ['jpg', 'jpeg', 'png', 'gif', 'webp', 'svg'].includes(ext)
                  return (
                    <div key={url} style={{ position: 'relative', border: '1px solid var(--outline-variant)', borderRadius: 10, overflow: 'hidden', aspectRatio: '1', background: 'var(--surface-container-lowest)' }}>
                      {isImage ? (
                        <img src={url} alt="" style={{ width: '100%', height: '100%', objectFit: 'contain', display: 'block', background: 'var(--surface-container-lowest)' }} />
                      ) : (
                        <div style={{ width: '100%', height: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 6, color: 'var(--primary)' }}>
                          <Icon name="attach_file" size={28} />
                          <span style={{ fontSize: 11, fontWeight: 700, color: 'var(--on-surface-variant)', maxWidth: '90%', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{url.split('/').pop()}</span>
                        </div>
                      )}
                      {isImage && (
                        <button
                          type="button"
                          onClick={() => { setEditorSrc(url); setEditorIndex(idx) }}
                          title="Edit image (crop / filters)"
                          style={{ position: 'absolute', bottom: 6, right: 6, width: 26, height: 26, borderRadius: '50%', border: 'none', background: 'rgba(77,65,223,0.9)', color: '#fff', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
                        >
                          <Icon name="tune" size={14} />
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => removeMedia(url)}
                        title="Remove"
                        style={{ position: 'absolute', top: 6, right: 6, width: 24, height: 24, borderRadius: '50%', border: 'none', background: 'rgba(0,0,0,0.55)', color: '#fff', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
                      >
                        <Icon name="close" size={14} />
                      </button>
                    </div>
                  )
                })}
              </div>
            )}
          </div>

          <div style={{ background: 'var(--surface-container-lowest)', borderRadius: 12, boxShadow: 'var(--shadow)', border: '1px solid var(--outline-variant)', overflow: 'hidden', marginBottom: 24 }}>
            <div style={{ background: 'var(--surface-container-highest)', padding: '8px 16px', borderBottom: '1px solid var(--outline-variant)', display: 'flex', alignItems: 'center', gap: 8 }}>
              <Icon name="qr_code_2" size={16} filled style={{ color: 'var(--primary)' }} />
              <span style={{ fontSize: 12, fontWeight: 600, color: 'var(--on-surface-variant)' }}>Post Preview</span>
            </div>
            <div style={{ padding: 16, display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div className="row">
                <div style={{ width: 32, height: 32, borderRadius: '50%', background: 'var(--primary-container)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--on-primary-container)', fontWeight: 700 }}>
                  {name ? name.charAt(0).toUpperCase() : 'B'}
                </div>
                <div>
                  <p style={{ margin: 0, fontSize: 13, fontWeight: 600 }}>{name || 'Business Page'}</p>
                  <p style={{ margin: 0, fontSize: 10, color: 'var(--on-surface-variant)' }}>Just now • 🌍</p>
                </div>
              </div>
              <p style={{ margin: 0, minHeight: 60, fontSize: 15, lineHeight: '24px', fontStyle: content ? 'normal' : 'italic', opacity: content ? 1 : 0.6 }}>
                {content || 'Your compelling AI generated copy will appear here...'}
              </p>
              {media.length > 0 ? (
                <img
                  src={media[0]}
                  alt=""
                  style={{ maxWidth: '100%', maxHeight: 200, objectFit: 'contain', borderRadius: 10, border: '1px solid rgba(199,196,216,0.2)', alignSelf: 'flex-start' }}
                />
              ) : (
                <div style={{ background: 'var(--surface-container)', borderRadius: 10, height: 128, display: 'flex', alignItems: 'center', justifyContent: 'center', border: '1px solid rgba(199,196,216,0.2)' }}>
                  <Icon name="image" size={32} />
                </div>
              )}
            </div>
          </div>

          <div className="glass-panel" style={{ padding: 16, display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderTop: '2px solid var(--secondary-container)', marginBottom: 80 }}>
            <div>
              <p style={{ margin: 0, fontSize: 12, fontWeight: 600, color: 'var(--on-surface-variant)' }}>Sentiment Score</p>
              <p style={{ margin: '4px 0 0', fontFamily: "'Space Grotesk', sans-serif", fontSize: 24, fontWeight: 700 }}>
                {sentiment ? `${sentiment.score} · ${sentiment.label}` : '--'}
              </p>
            </div>
            <Icon name="sentiment_satisfied" size={32} filled style={{ color: 'var(--secondary-container)' }} />
          </div>
        </div>
      </div>

      {/* Sticky bottom actions for mobile */}
      <div className="mobile-action-bar">
        <button className="btn flex-1" onClick={() => submit('draft')} disabled={busy}>
          Save Draft
        </button>
        <button className="btn btn-primary flex-1" onClick={() => submit('published')} disabled={busy || loadingEdit}>
          {busy ? 'Saving...' : editing ? 'Save Changes' : 'Publish'}
        </button>
      </div>

      {/* Desktop floating action buttons */}
      <div className="desktop-action-bar">
        <button className="btn" onClick={() => submit('draft')} disabled={busy}>
          Save Draft
        </button>
        <button className="btn btn-outline-primary" onClick={() => submit('scheduled')} disabled={busy}>
          <Icon name="calendar_month" size={16} /> Schedule
        </button>
        <button className="btn btn-primary btn-glow" onClick={() => submit('published')} disabled={busy || loadingEdit}>
          <Icon name="rocket" size={16} /> {busy ? 'Saving...' : editing ? 'Save Changes' : 'Publish Now'}
        </button>
      </div>

      {editorSrc && (
        <MediaEditor
          src={editorSrc}
          onCancel={() => { setEditorSrc(null); setEditorIndex(-1) }}
          onSave={async (newUrl) => {
            setMedia((prev) => {
              const next = [...prev]
              if (editorIndex >= 0 && editorIndex < next.length) next[editorIndex] = newUrl
              return next
            })
            setEditorSrc(null)
            setEditorIndex(-1)
            setSuccess('Image updated.')
          }}
        />
      )}
    </div>
  )
}
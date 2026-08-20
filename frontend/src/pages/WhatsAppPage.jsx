import { useEffect, useState } from 'react'
import { api } from '../api.js'
import Icon from '../components/Icon.jsx'

const SEGMENTS = [
  { label: 'VIP Customers', count: 142, phone: '+15551234001' },
  { label: 'Recent Signups', count: 58, phone: '+15551234002' },
  { label: 'All Subscribers', count: 1204, phone: '+15551234003' },
]

const MESSAGE_TYPES = [
  { label: 'Promotional Offer', value: 'promotional' },
  { label: 'Event Reminder', value: 'educational' },
  { label: 'General Update', value: 'engagement' },
]

const AI_DRAFTS = {
  promotional:
    "Hello! We're excited to announce our exclusive offer just for you. Get 20% off all premium services this weekend. Use code FLASH20 at checkout. We'd love to see you soon!",
  educational:
    "Heads up! Our upcoming event is here - join us for a fun and informative session. Reserve your spot today and bring a friend. We can't wait to see you there!",
  engagement:
    "Quick update from LocalAI Store - new arrivals have landed and we think you'll love them. Let us know if you have any questions. Thanks for being a loyal customer!",
}

const WA = {
  header: '#008069',
  chatBg: '#efeae2',
  inbound: '#ffffff',
  outbound: '#d9fdd3',
  inputBar: '#f0f2f5',
  tick: '#53bdeb',
  text: '#111b21',
}

function fmtWhen(ts) {
  if (!ts) return '-'
  const d = new Date(ts)
  return d.toLocaleDateString([], { month: 'short', day: 'numeric' }) + ', ' + d.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })
}

export default function WhatsAppPage() {
  const [segmentIdx, setSegmentIdx] = useState(0)
  const [msgType, setMsgType] = useState('promotional')
  const [message, setMessage] = useState('')
  const [records, setRecords] = useState({ messages: [], total: 0 })
  const [busy, setBusy] = useState(false)
  const [alert, setAlert] = useState(null)

  const segment = SEGMENTS[segmentIdx]
  const chars = message.length
  const words = message.trim() ? message.trim().split(/\s+/).length : 0

  const load = () => api.whatsapp.messages().then(setRecords)

  useEffect(() => {
    load().catch((e) => setAlert({ type: 'error', text: e.message }))
  }, [])

  const payload = () => ({
    business_type: 'restaurant',
    campaign_type: msgType,
    phone: segment.phone,
    message,
  })

  const handleSendNow = async () => {
    if (!message.trim()) {
      setAlert({ type: 'error', text: 'Type a message before sending.' })
      return
    }
    setBusy(true)
    setAlert(null)
    try {
      const created = await api.whatsapp.create(payload())
      await api.whatsapp.send(created.id)
      setMessage('')
      setAlert({ type: 'success', text: `Broadcast sent to ${segment.count} recipients.` })
      await load()
    } catch (e) {
      setAlert({ type: 'error', text: e.message })
    } finally {
      setBusy(false)
    }
  }

  const handleSchedule = async () => {
    if (!message.trim()) {
      setAlert({ type: 'error', text: 'Type a message before scheduling.' })
      return
    }
    setBusy(true)
    setAlert(null)
    try {
      await api.whatsapp.create({
        ...payload(),
        schedule_time: new Date(Date.now() + 2 * 60 * 60 * 1000).toISOString(),
      })
      setMessage('')
      setAlert({ type: 'success', text: 'Broadcast scheduled for later.' })
      await load()
    } catch (e) {
      setAlert({ type: 'error', text: e.message })
    } finally {
      setBusy(false)
    }
  }

  const useAI = () => {
    setMessage(AI_DRAFTS[msgType])
    setAlert(null)
  }

  const saveTemplate = () => {
    setAlert({ type: 'success', text: 'Template saved successfully.' })
  }

  const EMOJIS = ['🎉', '🎁', '🔥', '💥', '⚡', '✅']
  const insertEmoji = () => setMessage((m) => m + EMOJIS[Math.floor(Math.random() * EMOJIS.length)])
  const insertVariable = () => setMessage((m) => m + '{{firstName}}')

  return (
    <div className="page-body">
      <div className="page-header2">
        <div>
          <h2 className="page-title2">WhatsApp Campaign</h2>
          <p className="page-sub2">Design and schedule direct messaging broadcasts.</p>
        </div>
        <div className="row">
          <button className="btn" style={{ borderColor: 'var(--outline-variant)', color: 'var(--on-surface)' }} onClick={saveTemplate}>
            <Icon name="bookmark" size={16} /> Save Template
          </button>
        </div>
      </div>

      {alert && (
        <div className={`alert ${alert.type === 'error' ? 'alert-error' : 'alert-success'}`}>
          {alert.text}
        </div>
      )}

      <div className="grid grid-12">
        <div className="col-7" style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
          <div className="glass-panel" style={{ padding: 24 }}>
            <div className="card-title" style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 24 }}>
              <span style={{ display: 'flex', color: 'var(--primary)' }}><Icon name="tune" size={22} /></span>
              Campaign Setup
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 20, marginBottom: 20 }}>
              <div className="field" style={{ marginBottom: 0 }}>
                <label>Recipient List / Segment</label>
                <div style={{ position: 'relative' }}>
                  <select className="select" value={segmentIdx} onChange={(e) => setSegmentIdx(Number(e.target.value))}>
                    {SEGMENTS.map((s, i) => (
                      <option key={s.phone} value={i}>{s.label} ({s.count})</option>
                    ))}
                  </select>
                  <span style={{ position: 'absolute', right: 12, top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none', color: 'var(--outline)' }}>
                    <Icon name="expand_more" size={20} />
                  </span>
                </div>
              </div>
              <div className="field" style={{ marginBottom: 0 }}>
                <label>Message Type</label>
                <div style={{ position: 'relative' }}>
                  <select className="select" value={msgType} onChange={(e) => setMsgType(e.target.value)}>
                    {MESSAGE_TYPES.map((t) => (
                      <option key={t.value} value={t.value}>{t.label}</option>
                    ))}
                  </select>
                  <span style={{ position: 'absolute', right: 12, top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none', color: 'var(--outline)' }}>
                    <Icon name="expand_more" size={20} />
                  </span>
                </div>
              </div>
            </div>

            <div className="field">
              <label style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span>Message Body</span>
                <span className="btn-sm" style={{ color: 'var(--primary)', cursor: 'pointer', fontWeight: 700, fontSize: 13, display: 'flex', alignItems: 'center', gap: 4 }} onClick={useAI}>
                  <Icon name="auto_awesome" size={14} /> Use AI Assistant
                </span>
              </label>
              <textarea className="textarea" rows={6} value={message} onChange={(e) => setMessage(e.target.value)} placeholder="Hi {{First Name}}, we have a special offer for you..." />
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 8, fontSize: 12, color: 'var(--on-surface-variant)' }}>
                <div style={{ display: 'flex', gap: 16 }}>
                  <span><strong style={{ color: 'var(--on-surface)' }}>{chars}</strong> characters</span>
                  <span><strong style={{ color: 'var(--on-surface)' }}>{words}</strong> words</span>
                </div>
                <div style={{ display: 'flex', gap: 12 }}>
                  <button type="button" style={{ display: 'flex', alignItems: 'center', gap: 4, background: 'transparent', border: 'none', color: 'inherit', cursor: 'pointer', padding: 0, font: 'inherit' }} onClick={insertEmoji}><Icon name="mood" size={16} /> Emoji</button>
                  <button type="button" style={{ display: 'flex', alignItems: 'center', gap: 4, background: 'transparent', border: 'none', color: 'inherit', cursor: 'pointer', padding: 0, font: 'inherit' }} onClick={insertVariable}><Icon name="data_object" size={16} /> Variables</button>
                </div>
              </div>
            </div>
          </div>

          <div className="glass-panel" style={{ padding: 24, display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
            <button className="btn" style={{ borderColor: 'var(--outline-variant)', color: 'var(--on-surface)' }} onClick={handleSchedule} disabled={busy}>
              <Icon name="schedule" size={16} /> Schedule for Later
            </button>
            <button className="btn btn-primary" onClick={handleSendNow} disabled={busy}>
              <Icon name="send" size={16} /> Send Now ({segment.count} Recipients)
            </button>
          </div>

          <div className="glass-panel" style={{ padding: 24 }}>
            <div className="card-header" style={{ marginBottom: 8 }}>
              <span className="card-title">Recent Broadcasts</span>
              <span style={{ fontSize: 13, color: 'var(--on-surface-variant)' }}>{records.total} total</span>
            </div>
            {records.messages.length ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {records.messages.slice(0, 6).map((m) => (
                  <div key={m.id} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, padding: '12px 16px', borderRadius: 10, border: '1px solid transparent' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 12, minWidth: 0 }}>
                      <div style={{ width: 40, height: 40, borderRadius: '50%', background: m.status === 'sent' ? 'var(--primary-fixed)' : 'var(--surface-variant)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--primary)', flex: 'none' }}>
                        <Icon name="campaign" size={18} />
                      </div>
                      <div style={{ minWidth: 0 }}>
                        <div style={{ fontSize: 14, fontWeight: 600, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', maxWidth: 320 }}>{m.message || MESSAGE_TYPES.find((t) => t.value === m.campaign_type)?.label || 'Message'}</div>
                        <div style={{ fontSize: 12, color: 'var(--on-surface-variant)' }}>Sent to {m.phone || 'recipient'} • {fmtWhen(m.created_at)}</div>
                      </div>
                    </div>
                    <div style={{ textAlign: 'right', flex: 'none' }}>
                      {m.status === 'sent' ? (
                        <>
                          <span className="badge sent" style={{ display: 'flex', justifyContent: 'flex-end' }}>
                            <Icon name="done_all" size={14} /> Delivered
                          </span>
                          <div style={{ fontSize: 12, color: 'var(--primary)', marginTop: 4 }}>{m.engagement?.read ? 'Read' : m.engagement?.delivered ? `${m.engagement.delivered} delivered` : ''}</div>
                        </>
                      ) : (
                        <span className={`badge ${m.status || 'draft'}`}>{m.status || 'draft'}</span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="empty">No broadcasts yet. Compose and send your first message.</div>
            )}
          </div>
        </div>

        <div className="col-5" style={{ position: 'relative' }}>
          <div style={{ position: 'sticky', top: 96 }}>
            <span className="glass-panel live-badge" style={{ position: 'absolute', top: 12, right: 12, zIndex: 20, display: 'flex', alignItems: 'center', gap: 6, padding: '6px 10px', fontSize: 11, fontWeight: 700, color: 'var(--on-surface)', boxShadow: '0 4px 12px rgba(20,20,30,0.18)' }}>
              <span style={{ position: 'relative', display: 'inline-flex', width: 8, height: 8, flex: 'none' }}>
                <span style={{ position: 'absolute', inset: 0, borderRadius: '50%', background: '#00a884', animation: 'ping 1.4s cubic-bezier(0, 0, 0.2, 1) infinite' }} />
                <span style={{ position: 'relative', width: 8, height: 8, borderRadius: '50%', background: '#00a884', display: 'block' }} />
              </span>
              Live Preview
            </span>
            <div style={{
              border: '8px solid var(--surface-variant)',
              borderRadius: '3rem',
              overflow: 'hidden',
              boxShadow: '0 18px 40px rgba(20,20,30,0.18)',
              background: '#fff',
              maxWidth: 360,
              margin: '0 auto',
              aspectRatio: '9/19',
              display: 'flex',
              flexDirection: 'column',
            }}>
              <div style={{ background: WA.header, color: '#fff', padding: '28px 16px 12px', display: 'flex', alignItems: 'center', gap: 10 }}>
                <span style={{ display: 'flex' }}><Icon name="arrow_back" size={20} /></span>
                <div style={{ width: 34, height: 34, borderRadius: '50%', background: 'rgba(255,255,255,0.25)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--primary)', fontWeight: 700, flex: 'none' }}>L</div>
                <div style={{ flex: 1, overflow: 'hidden' }}>
                  <div style={{ fontSize: 14, fontWeight: 600, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>LocalAI Store</div>
                  <div style={{ fontSize: 11, color: 'rgba(255,255,255,0.8)' }}>Business Account</div>
                </div>
                <span style={{ display: 'flex' }}><Icon name="videocam" size={20} /></span>
                <span style={{ display: 'flex' }}><Icon name="call" size={20} /></span>
                <span style={{ display: 'flex' }}><Icon name="more_vert" size={20} /></span>
              </div>

              <div style={{ background: WA.chatBg, padding: 14, display: 'flex', flexDirection: 'column', gap: 10, flex: 1, overflowY: 'auto' }}>
                <div style={{ alignSelf: 'center', background: 'rgba(255,255,255,0.9)', padding: '4px 12px', borderRadius: 10, fontSize: 11, color: 'var(--on-surface-variant)', fontWeight: 700, boxShadow: 'var(--shadow)', textTransform: 'uppercase' }}>Today</div>

                <div style={{ alignSelf: 'flex-start', background: WA.inbound, borderRadius: '0 8px 8px 8px', padding: 8, boxShadow: '0 1px 1px rgba(0,0,0,0.06)', maxWidth: '85%' }}>
                  <div style={{ fontSize: 14, lineHeight: 1.3, color: WA.text }}>Hi, any upcoming sales?</div>
                  <div style={{ display: 'flex', justifyContent: 'flex-end', alignItems: 'center', gap: 4, marginTop: 4 }}>
                    <span style={{ fontSize: 10, color: 'var(--outline)' }}>10:42 PM</span>
                  </div>
                </div>

                {message ? (
                  <div style={{ alignSelf: 'flex-end', background: WA.outbound, borderRadius: '8px 0 8px 8px', padding: 8, boxShadow: '0 1px 1px rgba(0,0,0,0.06)', maxWidth: '85%' }}>
                    <div style={{ fontSize: 14, lineHeight: 1.3, color: WA.text, whiteSpace: 'pre-wrap' }}>{message}</div>
                    <div style={{ display: 'flex', justifyContent: 'flex-end', alignItems: 'center', gap: 4, marginTop: 4 }}>
                      <span style={{ fontSize: 10, color: 'var(--outline)' }}>10:45 PM</span>
                      <span style={{ display: 'flex', color: WA.tick }}><Icon name="done_all" size={14} filled /></span>
                    </div>
                  </div>
                ) : (
                  <div style={{ alignSelf: 'flex-end', background: WA.outbound, borderRadius: '8px 0 8px 8px', padding: 8, boxShadow: '0 1px 1px rgba(0,0,0,0.06)', maxWidth: '85%' }}>
                    <div style={{ fontSize: 14, lineHeight: 1.3, color: 'var(--outline)' }}>Type a message to see the live preview...</div>
                    <div style={{ display: 'flex', justifyContent: 'flex-end', alignItems: 'center', gap: 4, marginTop: 4 }}>
                      <span style={{ fontSize: 10, color: 'var(--outline)' }}>10:45 PM</span>
                      <span style={{ display: 'flex', color: WA.tick }}><Icon name="done_all" size={14} filled /></span>
                    </div>
                  </div>
                )}
              </div>

              <div style={{ background: WA.inputBar, padding: 10, display: 'flex', alignItems: 'flex-end', gap: 8 }}>
                <div style={{ flex: 1, background: '#fff', borderRadius: 999, minHeight: 40, display: 'flex', alignItems: 'center', padding: '0 12px', gap: 8 }}>
                  <span style={{ display: 'flex', color: 'var(--outline)' }}><Icon name="mood" size={20} /></span>
                  <span style={{ color: 'var(--outline)', fontSize: 14, flex: 1 }}>Message</span>
                  <span style={{ display: 'flex', color: 'var(--outline)' }}><Icon name="attach_file" size={20} /></span>
                  <span style={{ display: 'flex', color: 'var(--outline)' }}><Icon name="photo_camera" size={20} /></span>
                </div>
                <div style={{ width: 40, height: 40, borderRadius: '50%', background: '#00a884', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', flex: 'none' }}>
                  <Icon name="mic" size={20} />
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
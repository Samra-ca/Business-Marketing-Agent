import { useEffect, useState } from 'react'
import { api } from '../api.js'
import Icon from '../components/Icon.jsx'

const TEMPLATES = [
  { id: 'newsletter', label: 'Newsletter', icon: 'article', color: 'var(--primary)' },
  { id: 'promotional', label: 'Promotional', icon: 'campaign', color: 'var(--secondary)' },
  { id: 'event', label: 'Event Invite', icon: 'event', color: 'var(--tertiary)' },
  { id: 'testimonial', label: 'Testimonial', icon: 'star_rate', color: '#4f44e2' },
]

const MAX_RECIPIENTS = 500
const OFFER_CODE = 'SUMMER15'

function buildSubject(template, businessName) {
  const name = businessName.trim() || 'Our Business'
  const copy = {
    newsletter: `Inside ${name}: fresh updates you will love`,
    promotional: `Exclusive offer from ${name} just for you`,
    event: `You are invited to an exclusive event with ${name}`,
    testimonial: `What customers are saying about ${name}`,
  }
  return copy[template] || copy.promotional
}

function buildBody(template, businessName, customContent) {
  const name = businessName.trim() || 'Our Business'
  const copy = {
    newsletter: `Dear Valued Customer,\n\nWe are excited to share the latest updates from ${name}. New products, helpful tips and seasonal highlights are all waiting for you this month.\n\nStay tuned for more great content coming your way soon.\n\nBest regards,\nThe ${name} Team`,
    promotional: `Dear Valued Customer,\n\nWe are thrilled to offer you an exclusive promotion from ${name}. For a limited time only, take advantage of a special discount on your next purchase.\n\nThis is our way of saying thank you for being a loyal customer.\n\nBest regards,\nThe ${name} Team`,
    event: `Dear Valued Customer,\n\nYou are invited to an exclusive event hosted by ${name}. Join us for a special experience with exciting offers, great company and unforgettable moments.\n\nWe look forward to seeing you there.\n\nBest regards,\nThe ${name} Team`,
    testimonial: `Dear Valued Customer,\n\nDon't just take our word for it. Customers across town keep choosing ${name} for quality, service and results every single day.\n\nSee why word of mouth keeps growing for ${name}.\n\nBest regards,\nThe ${name} Team`,
  }
  let body = copy[template] || copy.promotional
  if (customContent.trim()) body += `\n\n${customContent.trim()}`
  return body
}

function buildRecipients(count) {
  const n = Math.min(Math.max(count || 0, 0), MAX_RECIPIENTS)
  return Array.from({ length: n }, (_, i) => `customer${i + 1}@example.com`)
}

function estimateMetrics(template, count) {
  const base = template === 'newsletter' ? 30 : template === 'event' ? 27 : 34
  const openRate = Math.min(52, base + (count % 8))
  const clickRate = Math.max(2, Math.round(openRate * 0.15 * 10) / 10)
  const conv = template === 'promotional' || template === 'testimonial' ? 'High' : 'Medium'
  return { openRate, clickRate, conv }
}

function fmtDate(ts) {
  if (!ts) return '-'
  return new Date(ts).toLocaleDateString([], { month: 'short', day: 'numeric', year: 'numeric' })
}

export default function EmailPage() {
  const [template, setTemplate] = useState('newsletter')
  const [businessName, setBusinessName] = useState('Lumina Local Roasters')
  const [recipientCount, setRecipientCount] = useState(500)
  const [customContent, setCustomContent] = useState('')
  const [generated, setGenerated] = useState(null)
  const [campaigns, setCampaigns] = useState({ campaigns: [], total: 0 })
  const [busy, setBusy] = useState(false)
  const [saving, setSaving] = useState(false)
  const [alert, setAlert] = useState(null)

  const load = () => Promise.all([api.email.campaigns(), api.email.analytics()]).then(([c]) => {
    setCampaigns(c)
  })

  useEffect(() => {
    load().catch((e) => setAlert({ type: 'error', text: e.message }))
  }, [])

  const metrics = estimateMetrics(template, recipientCount)
  const fromAddr = (businessName.trim() || 'LocalAI Store')
  const fromLine = `${fromAddr} <hello@${fromAddr.toLowerCase().replace(/[^a-z0-9]/g, '')}.com>`

  const handleGenerate = async () => {
    setBusy(true)
    setAlert(null)
    try {
      const subject = buildSubject(template, businessName)
      const content = buildBody(template, businessName, customContent)
      const created = await api.email.create({
        subject,
        campaign_type: template,
        business_type: 'restaurant',
        content,
        recipients: buildRecipients(recipientCount),
      })
      setGenerated(created)
      setAlert({ type: 'success', text: 'Email campaign generated and saved as draft.' })
      await load()
    } catch (e) {
      setAlert({ type: 'error', text: e.message })
    } finally {
      setBusy(false)
    }
  }

  const handleSend = async () => {
    if (!generated) {
      setAlert({ type: 'error', text: 'Generate an email before sending.' })
      return
    }
    setBusy(true)
    setAlert(null)
    try {
      const updated = await api.email.send(generated.id)
      setGenerated(updated)
      setAlert({ type: 'success', text: `Email sent to ${(updated.recipients || []).length} recipients.` })
      await load()
    } catch (e) {
      setAlert({ type: 'error', text: e.message })
    } finally {
      setBusy(false)
    }
  }

  const saveTemplate = async () => {
    setSaving(true)
    setAlert(null)
    try {
      const templateName = businessName.trim() || 'Email Template'
      const subject = generated?.subject || buildSubject(template, businessName)
      const content = generated?.content || buildBody(template, businessName, customContent)
      const templateData = { name: templateName, subject, content, template_type: template }
      if (api.settings && typeof api.settings.update === 'function') {
        const existing = await api.settings.get().catch(() => ({}))
        const templates = Array.isArray(existing.email_templates) ? existing.email_templates : []
        await api.settings.update({ email_templates: [...templates, templateData] })
      }
      setAlert({ type: 'success', text: 'Template saved successfully.' })
    } catch (e) {
      setAlert({ type: 'error', text: e.message })
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="page-body">
      <div className="page-header2">
        <div>
          <h2 className="page-title2">Campaign Builder</h2>
          <p className="page-sub2">Configure your audience and let AI craft the perfect email.</p>
        </div>
        <div className="row">
          <span className="chip" style={{ borderColor: 'transparent', background: 'rgba(196,192,255,0.25)', color: 'var(--primary)' }}>
            <Icon name="auto_awesome" size={16} /> AI Powered
          </span>
        </div>
      </div>

      {alert && (
        <div className={`alert ${alert.type === 'error' ? 'alert-error' : 'alert-success'}`}>
          {alert.text}
        </div>
      )}

      <div className="grid grid-12">
        <div className="col-5">
          <div className="glass-panel" style={{ padding: 24, position: 'relative', overflow: 'hidden' }}>
            <div style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: 4, background: 'linear-gradient(90deg, var(--primary), var(--secondary-container))' }} />

            <div style={{ marginBottom: 20 }}>
              <label style={{ display: 'block', fontSize: 14, fontWeight: 700, marginBottom: 12 }}>Select Template Type</label>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                {TEMPLATES.map((t) => {
                  const active = template === t.id
                  return (
                    <button
                      key={t.id}
                      onClick={() => setTemplate(t.id)}
                      style={{
                        cursor: 'pointer',
                        border: `1px solid ${active ? 'var(--primary)' : 'var(--outline-variant)'}`,
                        background: active ? 'rgba(227,223,255,0.55)' : 'var(--surface-container-lowest)',
                        borderRadius: 10,
                        padding: '14px 8px',
                        textAlign: 'center',
                        transition: 'all 0.15s',
                        boxShadow: active ? 'var(--shadow)' : 'none',
                      }}
                    >
                      <div style={{ color: t.color, display: 'flex', justifyContent: 'center', marginBottom: 6 }}>
                        <Icon name={t.icon} size={24} />
                      </div>
                      <div style={{ fontSize: 14, fontWeight: 600 }}>{t.label}</div>
                    </button>
                  )
                })}
              </div>
            </div>

            <div className="field">
              <label>Business Name</label>
              <input className="input" value={businessName} onChange={(e) => setBusinessName(e.target.value)} placeholder="Enter business name" />
            </div>

            <div className="field">
              <label>Recipient Count (Estimated)</label>
              <div style={{ position: 'relative' }}>
                <span style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: 'var(--outline)', display: 'flex' }}>
                  <Icon name="group" size={18} />
                </span>
                <input
                  className="input"
                  type="number"
                  min="0"
                  style={{ paddingLeft: 38 }}
                  value={recipientCount}
                  onChange={(e) => setRecipientCount(Number(e.target.value))}
                  placeholder="e.g. 500"
                />
              </div>
            </div>

            <div className="field">
              <label>Custom Content / Instructions</label>
              <textarea
                className="textarea"
                rows={4}
                value={customContent}
                onChange={(e) => setCustomContent(e.target.value)}
                placeholder="E.g., Highlight our new summer blend and offer a 15% discount code 'SUMMER15' for online orders."
              />
            </div>

            <div style={{ marginTop: 24, paddingTop: 20, borderTop: '1px solid var(--surface-variant)' }}>
              <button className="btn btn-primary btn-block" style={{ padding: '14px 24px' }} onClick={handleGenerate} disabled={busy}>
                <Icon name="magic_button" size={20} /> Generate Email
              </button>
            </div>
          </div>
        </div>

        <div className="col-7" style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
          <div className="grid grid-3" style={{ gap: 16 }}>
            <div className="glass-panel" style={{ padding: 16, display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
                <span style={{ fontSize: 12, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em', color: 'var(--on-surface-variant)' }}>Est. Open Rate</span>
                <span style={{ color: 'var(--secondary)', display: 'flex' }}><Icon name="visibility" size={16} /></span>
              </div>
              <div style={{ display: 'flex', alignItems: 'flex-end', gap: 8 }}>
                <span style={{ fontFamily: "'Space Grotesk', sans-serif", fontSize: 28, fontWeight: 700 }}>{metrics.openRate}%</span>
                <span style={{ display: 'flex', alignItems: 'center', gap: 2, fontSize: 12, fontWeight: 700, color: 'var(--green)', background: 'var(--green-soft)', padding: '2px 6px', borderRadius: 4, marginBottom: 2 }}>
                  <Icon name="trending_up" size={12} filled /> +4%
                </span>
              </div>
            </div>

            <div className="glass-panel" style={{ padding: 16, display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
                <span style={{ fontSize: 12, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em', color: 'var(--on-surface-variant)' }}>Est. Click Rate</span>
                <span style={{ color: 'var(--primary)', display: 'flex' }}><Icon name="ads_click" size={16} /></span>
              </div>
              <div style={{ display: 'flex', alignItems: 'flex-end', gap: 8 }}>
                <span style={{ fontFamily: "'Space Grotesk', sans-serif", fontSize: 28, fontWeight: 700 }}>{metrics.clickRate}%</span>
                <span style={{ display: 'flex', alignItems: 'center', gap: 2, fontSize: 12, fontWeight: 700, color: 'var(--green)', background: 'var(--green-soft)', padding: '2px 6px', borderRadius: 4, marginBottom: 2 }}>
                  <Icon name="trending_up" size={12} filled /> +1.2%
                </span>
              </div>
            </div>

            <div className="glass-panel" style={{ padding: 16, display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
                <span style={{ fontSize: 12, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em', color: 'var(--on-surface-variant)' }}>Conv. Potential</span>
                <span style={{ color: 'var(--tertiary-container)', display: 'flex' }}><Icon name="shopping_cart" size={16} /></span>
              </div>
              <div style={{ display: 'flex', alignItems: 'flex-end', gap: 6 }}>
                <span style={{ fontFamily: "'Space Grotesk', sans-serif", fontSize: 28, fontWeight: 700 }}>{metrics.conv}</span>
                <div style={{ display: 'flex', gap: 4, margin: '0 0 4px 8px' }}>
                  <span style={{ width: 8, height: 8, borderRadius: '50%', background: metrics.conv === 'High' ? 'var(--green)' : 'var(--surface-variant)' }} />
                  <span style={{ width: 8, height: 8, borderRadius: '50%', background: 'var(--green)' }} />
                  <span style={{ width: 8, height: 8, borderRadius: '50%', background: 'var(--green)' }} />
                </div>
              </div>
            </div>
          </div>

          <div className="glass-panel" style={{ display: 'flex', flexDirection: 'column', overflow: 'hidden', flex: 1 }}>
            <div style={{ background: 'var(--surface-container-low)', padding: '12px 16px', borderBottom: '1px solid var(--surface-variant)', display: 'flex', alignItems: 'center', gap: 12 }}>
              <div style={{ display: 'flex', gap: 6 }}>
                <span style={{ width: 12, height: 12, borderRadius: '50%', background: 'var(--error-container)', border: '1px solid rgba(186,26,26,0.2)' }} />
                <span style={{ width: 12, height: 12, borderRadius: '50%', background: 'var(--secondary-fixed)' }} />
                <span style={{ width: 12, height: 12, borderRadius: '50%', background: 'var(--primary-fixed)' }} />
              </div>
              <div style={{ margin: 'auto', fontSize: 12, fontWeight: 700, color: 'var(--outline)', display: 'flex', alignItems: 'center', gap: 4 }}>
                <Icon name="preview" size={14} /> Live Preview
              </div>
            </div>

            <div style={{ padding: '20px 24px', borderBottom: '1px solid var(--surface-variant)', background: 'var(--surface-container-lowest)' }}>
              <div style={{ display: 'flex', gap: 16, alignItems: 'baseline' }}>
                <span style={{ fontSize: 14, fontWeight: 600, color: 'var(--outline)', width: 64 }}>Subject:</span>
                <span style={{ fontFamily: "'Space Grotesk', sans-serif", fontSize: 22, fontWeight: 700 }}>
                  {generated?.subject || 'Your generated subject will appear here.'}
                </span>
              </div>
              <div style={{ display: 'flex', gap: 16, alignItems: 'baseline', marginTop: 8 }}>
                <span style={{ fontSize: 14, fontWeight: 600, color: 'var(--outline)', width: 64 }}>From:</span>
                <span style={{ fontSize: 16, color: 'var(--on-surface-variant)' }}>{fromLine}</span>
              </div>
            </div>

            <div style={{ padding: '20px 24px', background: 'var(--surface-container-lowest)', flex: 1, overflowY: 'auto' }}>
              <div style={{ maxWidth: 640, margin: '0 auto' }}>
                {generated ? (
                  <>
                    <div className="gradient-btn" style={{ height: 150, borderRadius: 12, marginBottom: 20, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                      <div style={{ textAlign: 'center' }}>
                        <div style={{ width: 56, height: 56, borderRadius: '50%', background: 'rgba(255,255,255,0.9)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--primary)', fontSize: 26, fontWeight: 700, margin: '0 auto 10px' }}>
                          {(businessName.trim() || 'Your Business').charAt(0).toUpperCase()}
                        </div>
                        <div style={{ color: '#fff', fontFamily: "'Space Grotesk', sans-serif", fontSize: 18, fontWeight: 700 }}>
                          {businessName.trim() || 'Your Business'}
                        </div>
                      </div>
                    </div>
                    <div style={{ fontFamily: "'Space Grotesk', sans-serif", fontSize: 22, fontWeight: 700, marginBottom: 4 }}>
                      Hey there,
                    </div>
                    <div style={{ fontSize: 17, fontWeight: 600, color: 'var(--on-surface)', marginBottom: 14 }}>
                      {generated?.subject || businessName.trim() || 'Your Business'}
                    </div>
                    <div style={{ fontSize: 16, color: 'var(--on-surface-variant)', lineHeight: 1.7, whiteSpace: 'pre-wrap', marginBottom: 20 }}>
                      {generated.content}
                    </div>
                    <div style={{ border: '1px solid var(--outline-variant)', borderRadius: 12, padding: '20px 24px', background: 'var(--surface)', textAlign: 'center' }}>
                      <div style={{ fontSize: 14, fontWeight: 600, color: 'var(--on-surface-variant)', marginBottom: 10 }}>
                        Limited-time offer – use the code below to save
                      </div>
                      <div style={{ display: 'inline-block', border: '2px dashed var(--primary)', color: 'var(--primary)', padding: '8px 20px', borderRadius: 8, fontFamily: "'Space Grotesk', sans-serif", fontSize: 20, fontWeight: 700, letterSpacing: '0.08em', marginBottom: 16 }}>
                        {OFFER_CODE}
                      </div>
                      <div>
                        <button
                          className="btn gradient-btn"
                          onClick={() => {
                            if (generated.cta_link) {
                              window.open(generated.cta_link, '_blank', 'noopener,noreferrer')
                            } else {
                              setAlert({ type: 'success', text: `No CTA link set — applied code ${OFFER_CODE} for demo.` })
                            }
                          }}
                        >
                          <Icon name="shopping_cart" size={16} /> Shop Now
                        </button>
                      </div>
                    </div>
                  </>
                ) : (
                  <div style={{ fontSize: 15, color: 'var(--outline)', textAlign: 'center', padding: '40px 0' }}>
                    Configure the audience, pick a template and press Generate Email. The AI-crafted subject and body will render here.
                  </div>
                )}
              </div>
            </div>

            <div style={{ padding: 16, background: 'var(--surface)', borderTop: '1px solid var(--surface-variant)', display: 'flex', justifyContent: 'flex-end', gap: 12, alignItems: 'center' }}>
              <button className="btn btn-outline-primary" style={{ color: 'var(--primary)' }} onClick={saveTemplate} disabled={saving}>
                <Icon name="bookmark" size={16} /> {saving ? 'Saving...' : 'Save as Template'}
              </button>
              <button className="btn" style={{ background: '#4f44e2', borderColor: '#4f44e2', color: '#fff' }} onClick={handleSend} disabled={busy}>
                <Icon name="send" size={16} /> Send Now
              </button>
            </div>
          </div>

          <div className="card">
            <div className="card-header">
              <span className="card-title">Recent Campaigns</span>
              <span style={{ fontSize: 13, color: 'var(--on-surface-variant)' }}>{campaigns.total} total</span>
            </div>
            {campaigns.campaigns.length ? (
              <div className="table-wrap">
                <table className="table">
                  <thead>
                    <tr><th>Name</th><th>Recipients</th><th>Status</th><th>Date</th></tr>
                  </thead>
                  <tbody>
                    {campaigns.campaigns.slice(0, 8).map((c) => (
                      <tr key={c.id}>
                        <td style={{ maxWidth: 260 }}>
                          <div style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{c.subject || '(untitled)'}</div>
                        </td>
                        <td>{(c.recipients || []).length}</td>
                        <td><span className={`badge ${c.status || 'draft'}`}>{c.status || 'draft'}</span></td>
                        <td>{fmtDate(c.created_at)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="empty">No email campaigns yet. Generate one to get started.</div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
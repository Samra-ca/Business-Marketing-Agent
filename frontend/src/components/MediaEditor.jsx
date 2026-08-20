import { useEffect, useRef, useState } from 'react'
import { api } from '../api.js'
import Icon from './Icon.jsx'

const PRESETS = [
  { name: 'Original', filter: 'none' },
  { name: 'Vivid', filter: 'saturate(1.4) contrast(1.1)' },
  { name: 'Warm', filter: 'sepia(0.3) saturate(1.2)' },
  { name: 'Cool', filter: 'hue-rotate(180deg) saturate(0.9)' },
  { name: 'Mono', filter: 'grayscale(1)' },
  { name: 'Fade', filter: 'contrast(0.85) brightness(1.1) saturate(0.8)' },
  { name: 'Vintage', filter: 'sepia(0.5) contrast(0.9) brightness(1.05)' },
]

export default function MediaEditor({ src, onCancel, onSave }) {
  const imgRef = useRef(null)
  const boxRef = useRef(null)
  const [filter, setFilter] = useState('none')
  const [crop, setCrop] = useState(null) // {x,y,w,h} in % of displayed image
  const [dragging, setDragging] = useState(null) // corner being dragged: 'tl','tr','bl','br','move'
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [dragStart, setDragStart] = useState(null)

  useEffect(() => {
    const box = boxRef.current
    if (!box) return
    const onMouseUp = () => setDragging(null)
    const onMouseMove = (e) => {
      if (!dragging || !dragStart) return
      const rect = box.getBoundingClientRect()
      const px = Math.min(Math.max(0, e.clientX - rect.left), rect.width)
      const py = Math.min(Math.max(0, e.clientY - rect.top), rect.height)
      const nx = px / rect.width
      const ny = py / rect.height

      setCrop((prev) => {
        const c = prev || { x: 0, y: 0, w: 1, h: 1 }
        let x = c.x, y = c.y, w = c.w, h = c.h
        if (dragging === 'move') {
          let dx = nx - dragStart.x
          let dy = ny - dragStart.y
          x = Math.min(Math.max(0, c.x + dx), 1 - c.w)
          y = Math.min(Math.max(0, c.y + dy), 1 - c.h)
        } else {
          if (dragging === 'br' || dragging === 'tl') {
            if (dragging === 'br') { w = nx - c.x; h = ny - c.y }
            else { x = nx; y = ny; w = c.x + c.w - nx; h = c.y + c.h - ny }
          } else if (dragging === 'tr') {
            x = c.x; y = ny; w = nx - c.x; h = c.y + c.h - ny
          } else if (dragging === 'bl') {
            x = nx; y = c.y; w = c.x + c.w - nx; h = ny - c.y
          }
          w = Math.max(0.04, w)
          h = Math.max(0.04, h)
          x = Math.min(Math.max(0, x), 1 - w)
          y = Math.min(Math.max(0, y), 1 - h)
        }
        return { x, y, w, h }
      })
    }
    window.addEventListener('mousemove', onMouseMove)
    window.addEventListener('mouseup', onMouseUp)
    return () => {
      window.removeEventListener('mousemove', onMouseMove)
      window.removeEventListener('mouseup', onMouseUp)
    }
  }, [dragging, dragStart])

  const begin = (corner, e) => {
    const rect = boxRef.current.getBoundingClientRect()
    setDragStart({ x: (e.clientX - rect.left) / rect.width, y: (e.clientY - rect.top) / rect.height })
    if (!crop) setCrop({ x: 0.05, y: 0.05, w: 0.9, h: 0.9 })
    setDragging(corner)
  }

  const handleImageLoad = () => {
    setCrop({ x: 0.05, y: 0.05, w: 0.9, h: 0.9 })
  }

  const apply = async () => {
    const img = imgRef.current
    if (!img) return
    setSaving(true)
    setError('')
    try {
      const natW = img.naturalWidth
      const natH = img.naturalHeight
      const c = crop || { x: 0, y: 0, w: 1, h: 1 }
      const sx = Math.round(c.x * natW)
      const sy = Math.round(c.y * natH)
      const sw = Math.round(c.w * natW)
      const sh = Math.round(c.h * natH)

      const canvas = document.createElement('canvas')
      canvas.width = sw
      canvas.height = sh
      const ctx = canvas.getContext('2d')
      ctx.filter = filter === 'none' ? 'none' : filter
      ctx.imageSmoothingQuality = 'high'
      ctx.drawImage(img, sx, sy, sw, sh, 0, 0, sw, sh)

      const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.92))
      if (!blob) throw new Error('Could not process image')
      const file = new File([blob], `edited-${Date.now()}.jpg`, { type: 'image/jpeg' })
      const res = await api.upload([file])
      const url = res?.files?.[0]?.url
      if (!url) throw new Error('Upload failed')
      onSave(url)
    } catch (e) {
      setError(e.message || 'Failed to edit image')
    } finally {
      setSaving(false)
    }
  }

  const handleBoxMouseDown = (e) => {
    if (e.target === boxRef.current || e.target.dataset.cropbox) begin('move', e)
  }

  return (
    <div style={{ position: 'fixed', inset: 0, zIndex: 100, background: 'rgba(10,10,20,0.75)', backdropFilter: 'blur(4px)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 24 }}>
      <div style={{ background: 'var(--surface-container-lowest)', borderRadius: 20, maxWidth: 760, width: '100%', maxHeight: '90vh', overflow: 'hidden', display: 'flex', flexDirection: 'column', boxShadow: '0 24px 60px rgba(0,0,0,0.45)' }}>
        <div className="card-header" style={{ padding: '16px 24px', margin: 0, borderBottom: '1px solid var(--outline-variant)' }}>
          <h3 className="card-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Icon name="tune" size={18} /> Edit Image
          </h3>
          <button className="btn btn-sm" style={{ background: 'transparent', border: 'none' }} onClick={onCancel}>
            <Icon name="close" size={20} />
          </button>
        </div>

        <div style={{ display: 'flex', gap: 20, padding: 20, flex: 1, minHeight: 0 }}>
          {/* Image + crop */}
          <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', minWidth: 0 }}>
            <div
              ref={boxRef}
              onMouseDown={handleBoxMouseDown}
              style={{ position: 'relative', maxWidth: '100%', maxHeight: 420, overflow: 'hidden', borderRadius: 12, border: '1px solid var(--outline-variant)', lineHeight: 0, cursor: crop ? 'move' : 'crosshair', touchAction: 'none' }}
            >
              <img
                ref={imgRef}
                src={src}
                alt="edit"
                onLoad={handleImageLoad}
                style={{ maxWidth: '100%', maxHeight: 420, display: 'block', filter }}
              />
              {crop && (
                <div
                  data-cropbox
                  style={{
                    position: 'absolute',
                    left: `${crop.x * 100}%`,
                    top: `${crop.y * 100}%`,
                    width: `${crop.w * 100}%`,
                    height: `${crop.h * 100}%`,
                    border: '2px solid #fff',
                    boxShadow: '0 0 0 9999px rgba(0,0,0,0.45)',
                    cursor: 'move',
                  }}
                >
                  {['tl', 'tr', 'bl', 'br'].map((corner) => (
                    <span
                      key={corner}
                      onMouseDown={(e) => { e.stopPropagation(); begin(corner, e) }}
                      style={{
                        position: 'absolute',
                        width: 12,
                        height: 12,
                        background: '#fff',
                        border: '2px solid var(--primary)',
                        borderRadius: '50%',
                        cursor: `${corner === 'tl' || corner === 'br' ? 'nwse-resize' : 'nesw-resize'}`,
                        ...(corner === 'tl' ? { left: -7, top: -7 } : {}),
                        ...(corner === 'tr' ? { right: -7, top: -7 } : {}),
                        ...(corner === 'bl' ? { left: -7, bottom: -7 } : {}),
                        ...(corner === 'br' ? { right: -7, bottom: -7 } : {}),
                      }}
                    />
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Controls */}
          <div style={{ width: 220, flex: 'none', display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div>
              <div className="muted" style={{ fontSize: 12, fontWeight: 700, marginBottom: 8 }}>Filters</div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6 }}>
                {PRESETS.map((p) => (
                  <button
                    key={p.name}
                    onClick={() => setFilter(p.filter)}
                    style={{
                      padding: '8px 4px',
                      borderRadius: 8,
                      border: `1px solid ${filter === p.filter ? 'var(--primary)' : 'var(--outline-variant)'}`,
                      background: filter === p.filter ? 'rgba(77,65,223,0.1)' : 'transparent',
                      color: 'var(--on-surface)',
                      fontWeight: 600,
                      fontSize: 12,
                      cursor: 'pointer',
                    }}
                  >
                    {p.name}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <div className="muted" style={{ fontSize: 12, fontWeight: 700, marginBottom: 8 }}>Crop</div>
              <p style={{ margin: 0, fontSize: 12, color: 'var(--on-surface-variant)' }}>
                Drag the box to move it, drag the corners to resize. Only the selected area will be kept.
              </p>
            </div>

            {error && <div className="alert alert-error">{error}</div>}

            <div style={{ marginTop: 'auto', display: 'flex', gap: 8 }}>
              <button className="btn" onClick={onCancel} disabled={saving} style={{ flex: 1 }}>Cancel</button>
              <button className="btn btn-primary" onClick={apply} disabled={saving} style={{ flex: 1 }}>
                <Icon name="check" size={16} /> {saving ? 'Saving...' : 'Apply'}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

import { useEffect, useRef, useState } from 'react'

const MIN_ZOOM = 1
const MAX_ZOOM = 4
const LOUPE_SIZE = 190
const LOUPE_POWER = 2.6
const clamp = (v, a, b) => Math.min(b, Math.max(a, v))
const reducedMotion = () =>
  typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches

/* Where the picture sits inside an <img> using object-fit: contain */
function contentRect(img) {
  const r = img.getBoundingClientRect()
  const ratio = (img.naturalWidth || 1) / (img.naturalHeight || 1)
  let w = r.width, h = r.height
  if (w / h > ratio) w = h * ratio
  else h = w / ratio
  return { left: r.left + (r.width - w) / 2, top: r.top + (r.height - h) / 2, width: w, height: h }
}

/**
 * Plan drawing viewer: 3D transition between drawings, eased pan / zoom,
 * pinch, double-click focus, loupe, minimap, hover tilt and swipe.
 *
 * item: { key, image, title }   dir: 1 | -1   onStep(delta)
 */
export default function PlanViewer({ item, dir = 1, onStep }) {
  const [shown, setShown] = useState(null)
  const [leaving, setLeaving] = useState(null)
  const [switched, setSwitched] = useState(false)
  const [loading, setLoading] = useState(true)
  const [failed, setFailed] = useState(false)
  const [zoomLabel, setZoomLabel] = useState(100)
  const [loupe, setLoupe] = useState(false)
  const [ratio, setRatio] = useState(null)
  const [hint, setHint] = useState(true)
  const [dragging, setDragging] = useState(false)

  const root = useRef(null)
  const viewport = useRef(null)
  const stage = useRef(null)
  const imgRef = useRef(null)
  const lens = useRef(null)
  const miniBox = useRef(null)
  const miniRect = useRef(null)
  const shownRef = useRef(null)
  const pointers = useRef(new Map())
  const gesture = useRef(null)
  const view = useRef({ z: 1, x: 0, y: 0, tz: 1, tx: 0, ty: 0, rx: 0, ry: 0, trx: 0, tRy: 0 })

  /* ---------- Maths ---------- */
  function baseSize() {
    const el = stage.current, img = imgRef.current
    if (!el || !img || !img.naturalWidth) return { w: 0, h: 0, vw: 0, vh: 0 }
    const vw = el.clientWidth, vh = el.clientHeight
    const aw = vw - 48, ah = vh - 48, r = img.naturalWidth / img.naturalHeight
    return aw / ah > r ? { w: ah * r, h: ah, vw, vh } : { w: aw, h: aw / r, vw, vh }
  }
  function clampPan(x, y, z) {
    const { w, h, vw, vh } = baseSize()
    const mx = Math.max(0, (w * z - vw) / 2 + 24)
    const my = Math.max(0, (h * z - vh) / 2 + 24)
    return [clamp(x, -mx, mx), clamp(y, -my, my)]
  }
  function zoomTo(nz, cx = 0, cy = 0) {
    const v = view.current
    nz = clamp(nz, MIN_ZOOM, MAX_ZOOM)
    const k = nz / v.tz
    ;[v.tx, v.ty] = clampPan(cx - (cx - v.tx) * k, cy - (cy - v.ty) * k, nz)
    v.tz = nz
    if (nz > 1.01) { v.trx = 0; v.tRy = 0 }
    setZoomLabel(Math.round(nz * 100))
    setHint(false)
  }
  function resetView(instant) {
    const v = view.current
    Object.assign(v, { tz: 1, tx: 0, ty: 0, trx: 0, tRy: 0 })
    if (instant) Object.assign(v, { z: 1, x: 0, y: 0, rx: 0, ry: 0 })
    setZoomLabel(100)
  }
  function fromCenter(e) {
    const r = viewport.current.getBoundingClientRect()
    return { cx: e.clientX - (r.left + r.width / 2), cy: e.clientY - (r.top + r.height / 2) }
  }

  const api = useRef({})
  api.current = { onStep, zoomTo, resetView, setLoupe }

  /* ---------- Load, then animate in ---------- */
  useEffect(() => {
    let cancelled = false
    setLoading(true)
    setFailed(false)
    const im = new Image()
    im.decoding = 'async'
    im.src = item.image
    const ready = im.decode ? im.decode() : new Promise((res, rej) => { im.onload = res; im.onerror = rej })
    ready.then(() => {
      if (cancelled) return
      const current = shownRef.current
      if (current && current.key !== item.key) {
        setLeaving({ ...current, leaveKey: current.key + '-' + Date.now() })
        setSwitched(true)
      }
      shownRef.current = item
      setShown(item)
      setRatio(im.naturalWidth / im.naturalHeight)
      resetView(true)
      setLoading(false)
    }).catch(() => { if (!cancelled) { setFailed(true); setLoading(false) } })
    return () => { cancelled = true }
  }, [item.key, item.image])

  useEffect(() => {
    if (!leaving) return
    const t = setTimeout(() => setLeaving(null), 950)
    return () => clearTimeout(t)
  }, [leaving])

  useEffect(() => {
    const t = setTimeout(() => setHint(false), 5000)
    return () => clearTimeout(t)
  }, [])

  /* ---------- Frame loop ---------- */
  useEffect(() => {
    let raf
    const reduce = reducedMotion()
    const tick = () => {
      const v = view.current
      const k = reduce ? 1 : 0.2
      v.z += (v.tz - v.z) * k
      v.x += (v.tx - v.x) * k
      v.y += (v.ty - v.y) * k
      v.rx += (v.trx - v.rx) * 0.08
      v.ry += (v.tRy - v.ry) * 0.08
      if (stage.current) {
        stage.current.style.transform =
          `rotateX(${v.rx.toFixed(3)}deg) rotateY(${v.ry.toFixed(3)}deg) translate3d(${v.x.toFixed(2)}px, ${v.y.toFixed(2)}px, 0) scale(${v.z.toFixed(4)})`
      }
      if (miniRect.current && imgRef.current && viewport.current && v.z > 1.02) {
        const c = contentRect(imgRef.current)
        const vp = viewport.current.getBoundingClientRect()
        const x0 = clamp((vp.left - c.left) / c.width, 0, 1), x1 = clamp((vp.right - c.left) / c.width, 0, 1)
        const y0 = clamp((vp.top - c.top) / c.height, 0, 1), y1 = clamp((vp.bottom - c.top) / c.height, 0, 1)
        const s = miniRect.current.style
        s.left = x0 * 100 + '%'; s.top = y0 * 100 + '%'
        s.width = (x1 - x0) * 100 + '%'; s.height = (y1 - y0) * 100 + '%'
      }
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [])

  /* ---------- Wheel (non-passive) ---------- */
  useEffect(() => {
    const el = viewport.current
    const onWheel = e => {
      e.preventDefault()
      const { cx, cy } = fromCenter(e)
      api.current.zoomTo(view.current.tz * Math.exp(-e.deltaY * (e.ctrlKey ? 0.01 : 0.0016)), cx, cy)
    }
    el.addEventListener('wheel', onWheel, { passive: false })
    return () => el.removeEventListener('wheel', onWheel)
  }, [])

  /* ---------- Keyboard ---------- */
  useEffect(() => {
    const onKey = e => {
      if (e.target.closest && e.target.closest('input, textarea, select')) return
      const zoomed = view.current.tz > 1.01
      if (e.key === 'ArrowRight' && !zoomed) api.current.onStep?.(1)
      else if (e.key === 'ArrowLeft' && !zoomed) api.current.onStep?.(-1)
      else if (e.key === '+' || e.key === '=') api.current.zoomTo(view.current.tz * 1.35)
      else if (e.key === '-' || e.key === '_') api.current.zoomTo(view.current.tz / 1.35)
      else if (e.key === '0') api.current.resetView()
      else if (e.key === 'l' || e.key === 'L') api.current.setLoupe(on => !on)
      else if (e.key === 'Escape') { api.current.resetView(); api.current.setLoupe(false) }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  useEffect(() => {
    const onResize = () => { const v = view.current; [v.tx, v.ty] = clampPan(v.tx, v.ty, v.tz) }
    window.addEventListener('resize', onResize)
    return () => window.removeEventListener('resize', onResize)
  }, [])

  /* ---------- Loupe ---------- */
  function updateLoupe(e) {
    const el = lens.current, img = imgRef.current
    if (!el || !img || !root.current) return
    const c = contentRect(img)
    const fx = (e.clientX - c.left) / c.width, fy = (e.clientY - c.top) / c.height
    if (fx < 0 || fx > 1 || fy < 0 || fy > 1) { el.style.opacity = 0; return }
    const b = root.current.getBoundingClientRect()
    const bw = c.width * LOUPE_POWER, bh = c.height * LOUPE_POWER
    el.style.opacity = 1
    el.style.left = e.clientX - b.left + 'px'
    el.style.top = e.clientY - b.top + 'px'
    el.style.backgroundSize = `${bw}px ${bh}px`
    el.style.backgroundPosition = `${-(fx * bw - LOUPE_SIZE / 2)}px ${-(fy * bh - LOUPE_SIZE / 2)}px`
  }

  /* ---------- Pointer ---------- */
  function onPointerDown(e) {
    if (e.button !== undefined && e.button !== 0) return
    viewport.current.setPointerCapture(e.pointerId)
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY })
    const v = view.current
    if (pointers.current.size === 1) gesture.current = { type: 'pan', sx: e.clientX, sy: e.clientY, ox: v.tx, oy: v.ty, moved: false }
    else if (pointers.current.size === 2) {
      const [a, b] = [...pointers.current.values()]
      gesture.current = { type: 'pinch', d: Math.hypot(a.x - b.x, a.y - b.y) }
    }
  }
  function onPointerMove(e) {
    const v = view.current
    if (pointers.current.has(e.pointerId)) pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY })
    const g = gesture.current
    if (g && g.type === 'pan') {
      const dx = e.clientX - g.sx, dy = e.clientY - g.sy
      if (!g.moved && Math.abs(dx) + Math.abs(dy) > 4) { g.moved = true; setDragging(true); setHint(false) }
      if (v.tz > 1.01) [v.tx, v.ty] = clampPan(g.ox + dx, g.oy + dy, v.tz)
    } else if (g && g.type === 'pinch' && pointers.current.size === 2) {
      const [a, b] = [...pointers.current.values()]
      const d = Math.hypot(a.x - b.x, a.y - b.y)
      const { cx, cy } = fromCenter({ clientX: (a.x + b.x) / 2, clientY: (a.y + b.y) / 2 })
      zoomTo(v.tz * (d / g.d), cx, cy)
      g.d = d
    }
    if (loupe) updateLoupe(e)
    if (!g && e.pointerType === 'mouse' && v.tz <= 1.01 && !loupe && !reducedMotion()) {
      const r = viewport.current.getBoundingClientRect()
      v.trx = -((e.clientY - r.top) / r.height - 0.5) * 4
      v.tRy = ((e.clientX - r.left) / r.width - 0.5) * 6
    }
  }
  function onPointerUp(e) {
    const g = gesture.current
    pointers.current.delete(e.pointerId)
    if (g && g.type === 'pan' && g.moved && view.current.tz <= 1.01) {
      const dx = e.clientX - g.sx
      if (Math.abs(dx) > 70) onStep?.(dx < 0 ? 1 : -1)
    }
    if (pointers.current.size === 0) { gesture.current = null; setDragging(false) }
  }
  function onPointerLeave() {
    const v = view.current
    v.trx = 0; v.tRy = 0
    if (lens.current) lens.current.style.opacity = 0
  }
  function onDoubleClick(e) {
    const { cx, cy } = fromCenter(e)
    if (view.current.tz > 1.2) resetView()
    else zoomTo(2.5, cx, cy)
  }
  function onMiniClick(e) {
    const r = miniBox.current.getBoundingClientRect()
    const fx = (e.clientX - r.left) / r.width - 0.5, fy = (e.clientY - r.top) / r.height - 0.5
    const v = view.current
    const { w, h } = baseSize()
    ;[v.tx, v.ty] = clampPan(-fx * w * v.tz, -fy * h * v.tz, v.tz)
  }

  const zoomed = zoomLabel > 101
  const cls = ['pv-viewport', zoomed && 'is-zoomed', dragging && 'is-dragging', loupe && 'is-loupe'].filter(Boolean).join(' ')

  return <div className="pv" ref={root}>
    {loading && shown && <div className="pv-progress" aria-hidden="true"><i /></div>}

    <div className={cls} ref={viewport} tabIndex={0}
      aria-label={`${item.title} drawing. Scroll or pinch to zoom, drag to move, double-click to focus.`}
      onPointerDown={onPointerDown} onPointerMove={onPointerMove} onPointerUp={onPointerUp}
      onPointerCancel={onPointerUp} onPointerLeave={onPointerLeave} onDoubleClick={onDoubleClick}>
      <div className="pv-stage" ref={stage}>
        {leaving && <img key={leaving.leaveKey} className="pv-layer is-leaving" style={{ '--dir': dir }}
          src={leaving.image} alt="" aria-hidden="true" draggable={false} />}
        {shown && <img key={shown.key} ref={imgRef} className={'pv-layer ' + (switched ? 'is-entering' : 'is-first')}
          style={{ '--dir': dir }} src={shown.image} alt={shown.title} draggable={false} />}
      </div>
    </div>

    {hint && shown && <div className="pv-hint" aria-hidden="true">
      <svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true"><path d="M12 3v18M3 12h18" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /></svg>
      Scroll to zoom · drag to move
    </div>}

    {shown && <div ref={lens} className={'pv-loupe' + (loupe ? ' is-on' : '')} aria-hidden="true"
      style={{ backgroundImage: `url("${shown.image}")`, width: LOUPE_SIZE, height: LOUPE_SIZE }} />}

    {shown && ratio && <div className={'pv-minimap' + (zoomed ? ' is-visible' : '')} aria-hidden={!zoomed}>
      <div className="pv-minimap-box" ref={miniBox} style={{ aspectRatio: ratio }} onClick={onMiniClick}>
        <img src={shown.image} alt="" draggable={false} />
        <span ref={miniRect} />
      </div>
    </div>}


    <div className="pv-zoom" aria-label="Drawing zoom">
      <button type="button" disabled={zoomLabel <= 100} onClick={() => zoomTo(view.current.tz / 1.35)} aria-label="Zoom out">&minus;</button>
      <button type="button" className="pv-zoom-value" onClick={() => resetView()} aria-label="Reset zoom">{zoomLabel}%</button>
      <button type="button" disabled={zoomLabel >= MAX_ZOOM * 100} onClick={() => zoomTo(view.current.tz * 1.35)} aria-label="Zoom in">+</button>
    </div>

    {failed
      ? <p className="pv-status" role="alert">Unable to open this drawing. Please select another.</p>
      : loading && !shown ? <p className="pv-status pv-preparing" role="status">Preparing your drawing…</p> : null}
  </div>
}
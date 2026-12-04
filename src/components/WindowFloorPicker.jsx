import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { windowFloors } from '../data/views'
import { WINDOW_BUILDING as B } from '../data/windowFloorShapes'
import WindowTowerModel from './WindowTowerModel.jsx'
import FloorHoverEffect from './FloorHoverEffect.jsx'
import useFloorLabelRepel from './useFloorLabelRepel.js'
import { floorScreenBox } from './floorHoverEffect.js'

const SHORT = { terrace: 'T', parking: '3', amenity: '8' }
const shortLabel = id => SHORT[id] || id
const previewAsset = (floor, time) => import.meta.env.BASE_URL + 'assets/360View/previews/' + encodeURIComponent(floor.file + '_' + time + '.jpg')
const pct = (value, total) => `${(value / total) * 100}%`

/**
 * Full-screen front render with the window-view floors.
 * Hover a floor: a light bar slides to it (one element, moved with transform, so it stays smooth),
 * the rest of the tower dims and a card with the floor's 360° preview follows alongside.
 */
export default function WindowFloorPicker({ time, onPick, onTimeChange, photoOnly = false }) {
  const mode = { Day: 'day', Eve: 'evening', Night: 'night' }[time] || 'evening'
  const floors = useMemo(() => windowFloors.filter(item => B.floors[item.id]), [])
  const stageRef = useRef(null)
  const hideTimer = useRef(null)
  const pointerType = useRef('mouse')
  const wasActive = useRef(false)
  const navigationTimer = useRef(null)
  const [plane, setPlane] = useState(null)        // where the image sits on screen (cover fit)
  const [active, setActive] = useState(null)      // floor id under the pointer
  const [shown, setShown] = useState(null)        // last floor shown, kept while the bar fades out
  const leaving = false
  const [ready, setReady] = useState({})          // panorama previews that have finished decoding

  useFloorLabelRepel(stageRef, plane)

  // Cover-fit the render: measured only on resize, never during hover
  useLayoutEffect(() => {
    const stage = stageRef.current
    const fit = () => {
      const { width, height } = stage.getBoundingClientRect()
      const scale = Math.max(width / B.width, height / B.height)
      const w = B.width * scale, h = B.height * scale
      setPlane({ scale, w, h, left: (width - w) / 2, top: (height - h) / 2, stageW: width, stageH: height })
    }
    fit()
    const observer = new ResizeObserver(fit)
    observer.observe(stage)
    return () => observer.disconnect()
  }, [])

  // Decode the panorama previews in the background so hovering never waits on a big image
  useEffect(() => {
    let cancelled = false
    const queue = floors.map(item => ({ id: item.id, src: previewAsset(item, time) }))
    const next = async () => {
      const job = queue.shift()
      if (!job || cancelled) return
      const image = new Image()
      image.src = job.src
      try { await image.decode(); if (!cancelled) setReady(r => ({ ...r, [job.src]: true })) } catch { /* missing image: card shows a plain tile */ }
      next()
    }
    const start = window.requestIdleCallback ? window.requestIdleCallback(next) : setTimeout(next, 300)
    return () => { cancelled = true; window.cancelIdleCallback?.(start); clearTimeout(start) }
  }, [floors, time])

  useEffect(() => () => { clearTimeout(hideTimer.current); clearTimeout(navigationTimer.current) }, [])

  const open = id => { clearTimeout(hideTimer.current); setActive(id); setShown(id) }
  const close = () => { clearTimeout(hideTimer.current); hideTimer.current = setTimeout(() => setActive(null), 300) }

  function go(id) {
    if (navigationTimer.current) return
    open(id)
    onPick(id)
  }

  // Mouse: click opens. Touch: first tap previews, second tap (or the card button) opens.
  function tapOrClick(id) {
    if (pointerType.current !== 'mouse' && !wasActive.current) open(id)
    else go(id)
  }

  // Screen position of a floor box (for the light bar and the card)
  const box = id => floorScreenBox(B.floors[id], plane)
  const current = shown && plane ? box(shown) : null
  const currentFloor = floors.find(item => item.id === shown)
  const towerRight = plane ? plane.left + (B.floors['11'][0] + B.floors['11'][2]) * plane.scale : 0
  const cardX = plane ? Math.max(12, Math.min(towerRight + 110, plane.stageW - 284)) : 0
  const cardY = current ? Math.min(Math.max(current.y + current.h / 2, 150), plane.stageH - 170) : 0
  const preview = currentFloor && previewAsset(currentFloor, time)

  return <div ref={stageRef} className={'wfp' + (active ? ' has-active' : '') + (leaving ? ' is-leaving' : '')}
    onPointerDown={event => { pointerType.current = event.pointerType; if (event.target === event.currentTarget) setActive(null) }}>

    {plane && <div className="wfp-plane" style={{
      width: plane.w, height: plane.h, left: plane.left, top: plane.top,
      transformOrigin: current ? `${current.x - plane.left + current.w / 2}px ${current.y - plane.top + current.h / 2}px` : '50% 50%'
    }}>
      <>{photoOnly ? <img className="wfp-image" src={B.image} alt="Rajpara tower architectural render" draggable={false} /> : <WindowTowerModel time={mode} />}</>

      {/* invisible hit areas, one per window-view floor */}
      {floors.map(item => {
        const [x, y, w, h] = B.floors[item.id]
        return <button key={item.id} type="button" className="wfp-hit"
          style={{ left: pct(x, B.width), top: pct(y, B.height), width: pct(w, B.width), height: pct(h, B.height) }}
          aria-label={`${item.label}: open the 360° window view`}
          onPointerEnter={event => event.pointerType === 'mouse' && open(item.id)}
          onPointerLeave={event => event.pointerType === 'mouse' && close()}
          onFocus={event => event.currentTarget.matches(':focus-visible') && open(item.id)} onBlur={close}
          onPointerDown={() => { wasActive.current = active === item.id }}
          onClick={() => tapOrClick(item.id)} />
      })}

      {/* floor ticks on the right edge of the tower */}
      {floors.map(item => {
        const [x, y, w, h] = B.floors[item.id]
        return <span key={item.id} className={'wfp-tick' + (active === item.id ? ' is-active' : '')}
          style={{ left: pct(x + w, B.width), top: pct(y + h / 2, B.height) }} aria-hidden="true">
          <i />{shortLabel(item.id)}
        </span>
      })}
    </div>}

    <FloorHoverEffect box={current} time={mode} />

    {/* Card that follows the bar */}
    {current && currentFloor && <div className="wfp-card" inert={!active || leaving}
      style={{ transform: `translate3d(${cardX}px, ${cardY}px, 0) translateY(-50%)` }}
      onPointerEnter={() => open(shown)} onPointerLeave={close}
      onFocus={() => open(shown)} onBlur={event => { if (!event.currentTarget.contains(event.relatedTarget)) close() }}>
      <div className="wfp-card-media">
        {floors.map(item => { const src = previewAsset(item, time); return ready[src] && <img key={src} src={src} alt="" decoding="async" style={{ opacity: src === preview ? 1 : 0 }} /> })}
        <span className="wfp-card-badge">360°</span>
      </div>
      <div className="wfp-card-body">
        <span className="wfp-card-eyebrow">Window view</span>
        <strong className="wfp-card-title">{currentFloor.label}</strong>
        <button type="button" className="wfp-card-cta" onClick={() => go(shown)}>
          Step inside <span aria-hidden="true">&rarr;</span>
        </button>
      </div>
    </div>}

    <aside className="wfp-panel">
      <span className="wfp-panel-eyebrow">360 View</span>
      <h1 className="wfp-panel-title">See the view<br />before you move in</h1>
      <p className="wfp-panel-text">Hover a floor on the tower, then step into its 360&deg; view.</p>
      <div className="wfp-panel-floors" role="group" aria-label="Floors">
        {[...floors].reverse().map(item => <button key={item.id} type="button"
          className={active === item.id ? 'is-active' : ''}
          onPointerEnter={event => event.pointerType === 'mouse' && open(item.id)} onPointerLeave={event => event.pointerType === 'mouse' && close()}
          onPointerDown={() => { wasActive.current = active === item.id }}
          onFocus={event => event.currentTarget.matches(':focus-visible') && open(item.id)} onBlur={close}
          onClick={() => tapOrClick(item.id)} aria-label={item.label}><span className="wfp-floor-label" aria-hidden="true">{shortLabel(item.id)}</span></button>)}
      </div>
    </aside>

    {onTimeChange && <div className="wfp-time" role="group" aria-label="Time of day">{[["Day", "Day"], ["Eve", "Evening"], ["Night", "Night"]].map(([id, label]) => <button key={id} type="button" aria-pressed={time === id} onClick={() => onTimeChange(id)}>{label}</button>)}</div>}
    <div className="wfp-fade" aria-hidden="true" />
  </div>
}



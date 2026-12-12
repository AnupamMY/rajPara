import { useState } from 'react'
import { useLocation, useSearchParams } from 'react-router-dom'
import { plans, planGroups } from '../data/views'
import { unitDetails, floorDetails, KEY_SLOTS } from '../data/unitDetails'
import PlanViewer from '../components/plan/PlanViewer'
import '../styles/plan-experience.css'

const pad = n => String(n).padStart(2, '0')

function Chevron({ dir = 'right', size = 16 }) {
  return <svg viewBox="0 0 24 24" width={size} height={size} aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
    <path d={dir === 'right' ? 'M9 6l6 6-6 6' : 'M15 6l-6 6 6 6'} />
  </svg>
}

function KeyPlan({ slot, title }) {
  return <svg viewBox="0 0 260 120" className="pl-keyplan" role="img" aria-label={`Key plan showing where ${title} sits on the floor`}>
    <rect x="6" y="10" width="110" height="100" fill="#FAF8F4" stroke="#3A3F3B" strokeWidth="2" />
    <rect x="144" y="10" width="110" height="100" fill="#FAF8F4" stroke="#3A3F3B" strokeWidth="2" />
    <rect x="116" y="22" width="28" height="76" fill="#E3EAE5" stroke="#3A3F3B" strokeWidth="1.5" />
    {KEY_SLOTS.map((s, i) =>
      <rect key={i} x={s.x} y={s.y} width="32" height="40" rx="1"
        fill={i === slot ? '#B08D57' : '#FFFFFF'} stroke="#3A3F3B" strokeWidth="1.2"
        className={i === slot ? 'is-active' : undefined} />)}
  </svg>
}

export default function Plan() {
  const [params, setParams] = useSearchParams()
  const group = planGroups.find(g => g.id === params.get('type')) || planGroups[0]
  const available = plans.filter(p => p.group === group.id)
  const requestedPlan = params.get('plan')
  const selectedId = requestedPlan === 'first-second' ? 'first' : requestedPlan
  const selected = available.find(p => p.id === selectedId) || available[0]
  const index = available.findIndex(p => p.id === selected.id)
  const isUnit = group.id === 'unit'
  const unit = isUnit ? unitDetails[selected.id] : null
  const floor = !isUnit ? floorDetails[selected.id] : null

  const [dir, setDir] = useState(1)
  const [mode, setMode] = useState('3d')
  const hasViews = !!unit?.views
  const image = hasViews ? unit.views[mode] : selected.image

  function choose(type, id, direction) {
    if (type === group.id && id === selected.id) return
    const nextIndex = available.findIndex(p => p.id === id)
    setDir(direction ?? (type !== group.id ? 1 : nextIndex > index ? 1 : -1))
    setParams({ type, plan: id }, { replace: true })
  }
  function step(delta) {
    const next = available[(index + delta + available.length) % available.length]
    choose(group.id, next.id, delta)
  }

  return <main id="main-content" className="tour-stage pl-page" tabIndex={-1}>
    {/* ---------- Plan list ---------- */}
    <aside className="pl-panel pl-sidebar">
      <div>
        <p className="pl-eyebrow">PLANS AND LAYOUTS</p>
        <h1 className="pl-title">Plans</h1>
      </div>

      <div className="pl-tabs" role="group" aria-label="Plan collection">
        {planGroups.map(g =>
          <button key={g.id} type="button" aria-pressed={group.id === g.id}
            onClick={() => choose(g.id, plans.find(p => p.group === g.id).id)}>
            {g.id === 'typical' ? 'Floor plans' : 'Unit plans'}
          </button>)}
      </div>

      <nav className="pl-list" aria-label={isUnit ? 'Select a unit' : 'Select a floor plan'}>
        {available.map((p, i) => {
          const d = unitDetails[p.id]
          const meta = isUnit
            ? (d ? `${d.config} · ${d.rera} sq.ft` : '')
            : floorDetails[p.id]?.note
          return <button key={p.id} type="button" aria-pressed={p.id === selected.id} onClick={() => choose(group.id, p.id)}>
            <span className="pl-list-num">{pad(i + 1)}</span>
            <span className="pl-list-text">
              <span className="pl-list-title">{p.title}</span>
             
            </span>
            <Chevron />
          </button>
        })}
      </nav>
    </aside>

    {/* ---------- Drawing ---------- */}
    <section className="pl-panel pl-board" aria-label={`${selected.title} drawing`}>
      <header className="pl-board-head">
        <div className="pl-board-title">
          <h2 key={selected.id}>{selected.title}</h2>
          {unit && <span className="pl-chip">{unit.config}</span>}
        </div>
        {hasViews && <div className="pl-tabs pl-tabs-inline" role="group" aria-label="Drawing view">
          <button type="button" aria-pressed={mode === '3d'} onClick={() => setMode('3d')}>3D view</button>
          <button type="button" aria-pressed={mode === '2d'} onClick={() => setMode('2d')}>2D plan</button>
        </div>}
      </header>

      <PlanViewer item={{ key: `${selected.id}-${hasViews ? mode : 'img'}`, image, title: selected.title }} dir={dir} onStep={step} />

      <footer className="pl-board-foot">
        <button type="button" className="pl-ghost-btn" onClick={() => step(-1)}><Chevron dir="left" />Previous</button>
        <div className="pl-dots" aria-label={`${pad(index + 1)} of ${pad(available.length)}`}>
          {available.map((p, i) => <span key={p.id} className={i === index ? 'is-active' : undefined} />)}
        </div>
        <button type="button" className="pl-ghost-btn" onClick={() => step(1)}>Next<Chevron /></button>
      </footer>
    </section>

    {/* ---------- Details ---------- */}
    {/* <aside className="pl-details" aria-label={`${selected.title} details`}>
      {unit ? <div className="pl-statement">
        <p className="pl-eyebrow pl-eyebrow-light">AREA STATEMENT</p>
        <p className="pl-area"><span>{unit.rera}</span><small>sq.ft RERA carpet</small></p>
        <dl>
          <div><dt>CONFIGURATION</dt><dd>{unit.config}</dd></div>
          <div><dt>BALCONY</dt><dd>{unit.balcony}{/^\d+$/.test(unit.balcony) ? ' sq.ft' : ''}</dd></div>
        </dl>
      </div> : <div className="pl-statement">
        <p className="pl-eyebrow pl-eyebrow-light">FLOOR</p>
        <p className="pl-area"><span className="pl-area-word">{floor?.label || selected.title}</span></p>
        {floor?.note && <p className="pl-statement-note">{floor.note}</p>}
      </div>}

      {unit && <div className="pl-panel pl-key">
        <div className="pl-key-head"><p className="pl-eyebrow">KEY PLAN</p><span>Typical floor</span></div>
        <KeyPlan slot={unit.keySlot} title={selected.title} />
        <p className="pl-key-note">Highlighted: {selected.title}. Positions are indicative.</p>
      </div>}

      <div className="pl-actions">
        <a className="pl-btn pl-btn-brass" href="#enquire">Enquire about {selected.title}</a>
        <a className="pl-btn pl-btn-outline" href={image} download>
          <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"><path d="M12 4v11M7 10l5 5 5-5M5 20h14" /></svg>
          Download plan
        </a>
      </div>
    </aside> */}
  </main>
}
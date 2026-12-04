import { useRef, useState } from 'react'
import BlinkingEye from '../components/BlinkingEye'
import { useSearchParams } from 'react-router-dom'
import { planWindowDirections } from '../data/planWindowDirections'
import DirectionalWindowView from '../components/directional-view/WindowView'
import '../styles/plan-window-view.css'

const planImage = import.meta.env.BASE_URL + 'assets/windowView/typicalFloorPlan.png'

export default function PlanWindowView() {
  const [params, setParams] = useSearchParams()
  const [status, setStatus] = useState('loading')
  const eyeRefs = useRef({})
  const selected = planWindowDirections.find(item => item.id === params.get('direction'))

  function choose(id) {
    setParams(previous => {
      const next = new URLSearchParams(previous)
      if (id) next.set('direction', id)
      else next.delete('direction')
      return next
    }, { replace: true })
  }

  return <main id="main-content" className="tour-stage pw-page" tabIndex={-1}>
    <section inert={selected ? true : undefined} className="pw-stage" aria-label="Typical floor plan with window view eye markers">
      <div className="pw-plan">
        <img src={planImage} alt="Typical floor plan. North at the Smoke Check Lobby; east beside flats 02 and 03." draggable={false} onLoad={() => setStatus('ready')} onError={() => setStatus('error')} />
        {status === 'ready' && planWindowDirections.map(item => <button key={item.id} type="button" className="pw-eye" style={{ left: `${item.left}%`, top: `${item.top}%` }} aria-label={`${item.label} window view: ${item.location}`} title={`${item.label} · ${item.location}`} aria-pressed={selected?.id === item.id} ref={element => { eyeRefs.current[item.id] = element }} onClick={() => choose(item.id)}>
          <BlinkingEye />
        </button>)}
      </div>
      {status !== 'ready' && <p className="pw-status" role="status">{status === 'error' ? 'Unable to load floor plan. Please reload.' : 'Loading floor plan…'}</p>}
    </section>
    {selected && <DirectionalWindowView open direction={selected.id} onClose={() => { choose(null); requestAnimationFrame(() => eyeRefs.current[selected.id]?.focus()) }} />}
  </main>
}

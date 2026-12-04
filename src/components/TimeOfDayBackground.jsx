import { useEffect, useRef } from 'react'
import './TimeOfDayBackground.css'

const grades = {
  day: { filter: 'brightness(1.32) saturate(1.12) contrast(.92)', sky: .95, sun: .55, night: 0, lights: 0 },
  evening: { filter: 'none', sky: 0, sun: 0, night: 0, lights: 0 },
  night: { filter: 'brightness(.74) saturate(.8) contrast(1.08)', sky: 0, sun: 0, night: 1, lights: .65 },
}

export default function TimeOfDayBackground({ time = 'evening', images, duration = 1600, objectPosition = '50% 50%', alt = 'rajPara tower' }) {
  const mode = grades[time] ? time : 'evening'
  const grade = images[mode] ? { filter: 'none', sky: 0, sun: 0, night: 0, lights: 0 } : grades[mode]
  const sweep = useRef(null)
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const animation = sweep.current?.animate([
      { opacity: 0, transform: 'translateY(-100%)' },
      { opacity: .35, offset: .2 },
      { opacity: 0, transform: 'translateY(250%)' },
    ], { duration, easing: 'ease-in-out' })
    return () => animation?.cancel()
  }, [mode, duration])
  const sources = [...new Set([images.evening, ...Object.values(images)].filter(Boolean))]
  const active = images[mode] || images.evening
  return <div className="tod-background" style={{ '--tod-duration': `${duration}ms`, '--tod-position': objectPosition }}>
    {sources.map(src => <img key={src} className="tod-layer tod-image" src={src} alt={src === active ? alt : ''} aria-hidden={src !== active} draggable="false"
      style={{ opacity: src === active ? 1 : 0, filter: src === active ? grade.filter : 'none' }} />)}
    <img className="tod-layer tod-lights" src={images.evening} alt="" aria-hidden="true" draggable="false" style={{ opacity: grade.lights }} />
    <div className="tod-layer tod-sky" style={{ opacity: grade.sky }} />
    <div className="tod-layer tod-sun" style={{ opacity: grade.sun }} />
    <div className="tod-layer tod-night" style={{ opacity: grade.night }} />
    <div ref={sweep} className="tod-sweep" />
  </div>
}

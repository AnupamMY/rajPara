import { GLOW_BY_TIME } from './floorHoverEffect.js'

// Gold fill and frame only; pointer picking and navigation belong to the host.
export default function FloorHoverEffect({ box, time = 'evening' }) {
  if (!box) return null
  return <div className="wfp-floor-effect" aria-hidden="true" style={{
    '--floor-glow': GLOW_BY_TIME[time] || GLOW_BY_TIME.evening,
    transform: `translate3d(${box.x}px, ${box.y}px, 0)`, width: box.w, height: box.h,
  }} />
}

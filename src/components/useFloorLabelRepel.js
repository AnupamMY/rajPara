import { useEffect } from 'react'

// Decorative labels repel; the floor hit areas remain anchored to the render.
export default function useFloorLabelRepel(stageRef, plane) {
  useEffect(() => {
    const stage = stageRef.current
    if (!stage || !plane) return
    // Panels can hide or replace their labels while a frame is queued.
    const getLabels = () => [...stage.querySelectorAll('.wfp-tick, .wfp-floor-label')]
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)')
    let frame = 0
    let pointer = null
    function reset() {
      pointer = null
      cancelAnimationFrame(frame)
      frame = 0
      getLabels().forEach(label => {
        label.style.removeProperty('--repel-x')
        label.style.removeProperty('--repel-y')
      })
    }
    function paint() {
      frame = 0
      if (!pointer || motion.matches) return

      getLabels().forEach(label => {
        // Offset positions are unaffected by the animated transform.
        const parent = label.offsetParent
        if (!parent || !label.isConnected || !stage.contains(label)) {
          label.style.removeProperty('--repel-x')
          label.style.removeProperty('--repel-y')
          return
        }
        const anchor = parent.getBoundingClientRect()
        const x = anchor.left + label.offsetLeft + label.offsetWidth / 2
        const y = anchor.top + label.offsetTop + (label.classList.contains('wfp-tick') ? 0 : label.offsetHeight / 2)
        const dx = x - pointer.x
        const dy = y - pointer.y
        const distance = Math.hypot(dx, dy)
        const force = Math.max(0, 1 - distance / 150)
        const shift = 26 * force * force
        label.style.setProperty('--repel-x', `${distance > .01 ? dx / distance * shift : shift}px`)
        label.style.setProperty('--repel-y', `${distance > .01 ? dy / distance * shift : 0}px`)
      })
    }
    function move(event) {
      if (event.pointerType !== 'mouse' || motion.matches) { reset(); return }
      pointer = { x: event.clientX, y: event.clientY }
      if (!frame) frame = requestAnimationFrame(paint)
    }
    stage.addEventListener('pointermove', move, { passive: true })
    stage.addEventListener('pointerleave', reset)
    stage.addEventListener('pointercancel', reset)
    motion.addEventListener('change', reset)
    window.addEventListener('blur', reset)
    return () => {
      reset()
      stage.removeEventListener('pointermove', move)
      stage.removeEventListener('pointerleave', reset)
      stage.removeEventListener('pointercancel', reset)
      motion.removeEventListener('change', reset)
      window.removeEventListener('blur', reset)
    }
  }, [stageRef, plane])
}

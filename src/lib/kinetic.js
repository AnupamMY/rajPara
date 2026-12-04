export const DRAG_SENSITIVITY = 60
export const KINETIC_FRICTION = 0.90
export const LERP_SMOOTHING = 0.025
const FRAME_DURATION = 1000 / 60

export function wrapFrame(frame, count) {
  return ((frame % count) + count) % count
}

export function easeFrame(position, target, elapsed) {
  return position + (target - position) * (1 - Math.pow(1 - LERP_SMOOTHING, elapsed / FRAME_DURATION))
}

export function coastFrame(position, velocity, elapsed) {
  const rate = -Math.log(KINETIC_FRICTION) / FRAME_DURATION
  const decay = Math.exp(-rate * elapsed)
  return { position: position + velocity * (1 - decay) / rate, velocity: velocity * decay }
}


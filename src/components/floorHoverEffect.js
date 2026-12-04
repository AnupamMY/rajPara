export const GLOW_BY_TIME = { day: '#FFE6B0', evening: '#FFD994', night: '#FFCF7A' }

// Floor regions are image pixels. Use the same cover-fit plane as the background.
export function floorScreenBox(region, plane) {
  const [x, y, width, height] = region
  return { x: plane.left + x * plane.scale, y: plane.top + y * plane.scale, w: width * plane.scale, h: height * plane.scale }
}

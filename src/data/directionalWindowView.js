import { windowFloors, windowTimes } from './views'
import { planWindowDirections, directionWindowAsset } from './planWindowDirections'

export const WINDOW_VIEW_FLOORS = [...windowFloors].reverse().map(floor => ({ ...floor, menu: floor.id, label: floor.label.toUpperCase() }))
export const DEFAULT_VIEW_ID = 'terrace'
export const WINDOW_VIEW_TIMES = windowTimes.map(time => ({ ...time, id: time.id === 'Day' ? 'day' : time.id === 'Eve' ? 'evening' : 'night', fileToken: time.id }))
export function getWindowViewAssets(floor, time, direction) {
  const selectedDirection = planWindowDirections.find(item => item.id === direction)
  const selectedTime = WINDOW_VIEW_TIMES.find(item => item.id === time)
  if (!floor || !selectedDirection || !selectedTime) return null
  const image = directionWindowAsset(floor, selectedTime.fileToken, selectedDirection)
  return { image, preview: image }
}

const DRIVE_TIME_PATTERN = /^(.*?)\s*(\d+)\s*(?:MIN|MINS)\b\.?$/i

export function splitLandmarkTitle(title) {
  const clean = String(title ?? '').trim()
  const match = DRIVE_TIME_PATTERN.exec(clean)
  if (!match) return { name: clean, meta: '' }
  return { name: match[1].trim(), meta: `${match[2]} min` }
}


export function landmarkDetail(landmark) {
  const detail = String(landmark?.description ?? '').trim()
  const title = String(landmark?.title ?? '').trim()
  if (!detail || detail === 'Edit description here') return ''
  return detail.toLowerCase() === title.toLowerCase() ? '' : detail
}


export const isMapped = (landmark) => Array.isArray(landmark?.position)


export const countByCategory = (landmarks = []) =>
  landmarks.reduce((counts, landmark) => {
    counts[landmark.category] = (counts[landmark.category] ?? 0) + 1
    return counts
  }, {})


export function filterByCategory(landmarks = [], category = 'all') {
  if (category === 'all') return landmarks
  return landmarks.filter((landmark) => landmark.category === category)
}

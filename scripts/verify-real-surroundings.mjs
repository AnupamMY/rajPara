import assert from 'node:assert/strict'
import { loadRealSurroundings } from '../src/lib/real-surroundings.js'
import { SITE } from '../src/data/site.js'

await assert.rejects(loadRealSurroundings({ lat: null, lng: null }), /latitude and longitude/)
const controller = new AbortController()
controller.abort()
await assert.rejects(loadRealSurroundings(SITE, { signal: controller.signal }), { name: 'AbortError' })
const data = await loadRealSurroundings({ ...SITE, trees: true }, { signal: AbortSignal.timeout(30000) })
try {
  assert.ok(data.buildings?.getAttribute('position').count > 0, 'Real location should contain buildings')
  assert.ok(data.roads?.getAttribute('position').count > 0, 'Real location should contain roads')
  const counts = {}
  for (const [name, geometry] of Object.entries(data)) {
    if (name === 'trees' || !geometry) continue
    const positions = geometry.getAttribute('position')
    assert.ok(Array.from(positions.array).every(Number.isFinite), `${name} has finite coordinates`)
    geometry.computeBoundingBox()
    counts[name] = positions.count
  }
  assert.equal(data.trees.length % 4, 0)
  assert.ok(data.trees.length <= 6400)
  console.log(JSON.stringify({ location: [SITE.lat, SITE.lng], vertices: counts, trees: data.trees.length / 4 }))
} finally {
  Object.values(data).forEach(value => value?.dispose?.())
}
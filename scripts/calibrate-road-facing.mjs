import { VectorTile } from '@mapbox/vector-tile'
import { PbfReader } from 'pbf'
import { SITE } from '../src/data/site.js'
const D = Math.PI / 180, z = 14, n = 2 ** z
const tx = Math.floor((SITE.lng + 180) / 360 * n)
const ty = Math.floor((1 - Math.log(Math.tan(SITE.lat * D) + 1 / Math.cos(SITE.lat * D)) / Math.PI) / 2 * n)
const meta = await (await fetch('https://tiles.openfreemap.org/planet')).json()
const url = meta.tiles[0].replace('{z}', z).replace('{x}', tx).replace('{y}', ty)
const tile = new VectorTile(new PbfReader(new Uint8Array(await (await fetch(url)).arrayBuffer())))
const roads = tile.layers.transportation
const point = p => {
  const lng = (tx + p.x / roads.extent) / n * 360 - 180
  const lat = Math.atan(Math.sinh(Math.PI * (1 - 2 * (ty + p.y / roads.extent) / n))) / D
  return [(lng - SITE.lng) * 111320 * Math.cos(SITE.lat * D), (lat - SITE.lat) * 110574]
}
const results = []
for (let i = 0; i < roads.length; i++) {
  const f = roads.feature(i)
  if (!['primary', 'secondary', 'tertiary', 'minor', 'service'].includes(f.properties.class) || f.properties.brunnel) continue
  for (const line of f.loadGeometry()) {
    const pts = line.map(point)
    for (let j = 1; j < pts.length; j++) {
      const [x, y] = pts[j-1], dx = pts[j][0] - x, dy = pts[j][1] - y
      const length = dx*dx + dy*dy
      if (length < 1) continue
      const t = Math.max(0, Math.min(1, -(x*dx+y*dy)/length))
      const q = [x+t*dx, y+t*dy]
      results.push({ distance: Math.hypot(...q), bearing: (Math.atan2(q[0], q[1]) / D + 360) % 360, nearest: q, road: f.properties })
    }
  }
}
console.log(JSON.stringify(results.sort((a,b)=>a.distance-b.distance).slice(0,5), null, 2))

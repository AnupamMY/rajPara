/**
 * Real neighbourhood around the tower, built from OpenStreetMap data served free by OpenFreeMap
 * (no API key, no account, no billing). Returns plain three.js geometry in the tour's metre space:
 * tower at the origin, +Y up, the render's camera looking from +Z.
 *
 *   npm install @mapbox/vector-tile pbf
 *
 * Required credit (keep it visible): © OpenStreetMap contributors, OpenFreeMap, OpenMapTiles.
 */
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { VectorTile } from "@mapbox/vector-tile";
import { PbfReader as Pbf } from "pbf";



const TILEJSON = "https://tiles.openfreemap.org/planet";
const Z = 14; // OpenFreeMap's most detailed zoom (one tile is about 2.3 km at Mumbai's latitude)
const D = Math.PI / 180;

const ROAD_WIDTH = {
	motorway: 20, trunk: 17, primary: 14, secondary: 12, tertiary: 10,
	minor: 7.5, service: 5, busway: 8, raceway: 8
};
const LIT_ROADS = new Set(["motorway", "trunk", "primary", "secondary", "tertiary", "minor"]);
const GREEN = new Set(["grass", "wood", "forest", "park", "meadow", "scrub", "garden", "nature_reserve", "recreation_ground", "playground", "pitch", "cemetery"]);

/* ---------------- tiles ---------------- */
async function tileUrl(signal) {
  const response = await fetch(TILEJSON, { signal });
  if (!response.ok) throw new Error('OpenFreeMap TileJSON ' + response.status);
  const data = await response.json();
  if (!data.tiles?.[0]) throw new Error('OpenFreeMap returned no tile endpoint');
  return data.tiles[0];
}
const lon2t = (lon) => ((lon + 180) / 360) * 2 ** Z;
const lat2t = (lat) => ((1 - Math.log(Math.tan(lat * D) + 1 / Math.cos(lat * D)) / Math.PI) / 2) * 2 ** Z;
const t2lon = (x) => (x / 2 ** Z) * 360 - 180;
const t2lat = (y) => Math.atan(Math.sinh(Math.PI * (1 - (2 * y) / 2 ** Z))) / D;

async function loadTiles(lat, lng, radius, signal) {
	const url = await tileUrl(signal);
	const dLat = radius / 110574, dLng = radius / (111320 * Math.cos(lat * D));
	const x0 = Math.floor(lon2t(lng - dLng)), x1 = Math.floor(lon2t(lng + dLng));
	const y0 = Math.floor(lat2t(lat + dLat)), y1 = Math.floor(lat2t(lat - dLat));
	const jobs = [];
	for (let x = x0; x <= x1; x++)
		for (let y = y0; y <= y1; y++)
			jobs.push(
				fetch(url.replace("{z}", Z).replace("{x}", x).replace("{y}", y), { signal })
					.then((r) => {
						if (!r.ok) throw new Error("tile " + x + "/" + y + " " + r.status);
						return r.arrayBuffer();
					})
					.then((buf) => ({ x, y, tile: new VectorTile(new Pbf(new Uint8Array(buf))) }))
			);
	return Promise.all(jobs);
}

/* ---------------- geometry helpers ---------------- */
// lon/lat -> tour metres, rotated so the facade direction (frontBearing) points to +Z
function makeProjector({ lat, lng, frontBearing = 0, offset = [0, 0] }) {
	const kx = 111320 * Math.cos(lat * D), ky = 110574;
	const phi = Math.PI - frontBearing * D, c = Math.cos(phi), s = Math.sin(phi);
	return (lon, la) => {
		const x = (lon - lng) * kx, z = -(la - lat) * ky;
		return [x * c - z * s + offset[0], x * s + z * c + offset[1]];
	};
}

const ringArea = (r) => {
	let a = 0;
	for (let i = 0, j = r.length - 1; i < r.length; j = i++) a += r[j].x * r[i].y - r[i].x * r[j].y;
	return a / 2;
};

// vector-tile polygons: exterior rings have positive area in tile coords, holes follow them
function polygons(feature) {
	const out = [];
	let cur = null;
	for (const ring of feature.loadGeometry()) {
		if (ring.length < 3) continue;
		const a = ringArea(ring);
		if (a === 0) continue;
		if (a > 0) out.push((cur = [ring]));
		else if (cur) cur.push(ring);
	}
	return out;
}

const inRing = (x, z, ring) => {
	let inside = false;
	for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
		const [xi, zi] = ring[i], [xj, zj] = ring[j];
		if ((zi > z) !== (zj > z) && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) inside = !inside;
	}
	return inside;
};

const centroid = (ring) => {
	let x = 0, z = 0;
	ring.forEach((p) => { x += p[0]; z += p[1]; });
	return [x / ring.length, z / ring.length];
};

// each tile repeats a margin of its neighbours; keep a piece only in the tile that owns its centre
const owned = (ring, ext) => {
	let x = 0, y = 0;
	ring.forEach((p) => { x += p.x; y += p.y; });
	x /= ring.length; y /= ring.length;
	return x >= 0 && x < ext && y >= 0 && y < ext;
};

const shapeFrom = (rings) => {
	const shape = new THREE.Shape(rings[0].map(([x, z]) => new THREE.Vector2(x, -z)));
	for (let k = 1; k < rings.length; k++) shape.holes.push(new THREE.Path(rings[k].map(([x, z]) => new THREE.Vector2(x, -z))));
	return shape;
};

/* flat strips for roads: one quad per segment plus a round joint at every vertex */
function stripBuilder(y) {
	const pos = [];
	const tri = (a, b, c) => pos.push(a[0], y, a[1], b[0], y, b[1], c[0], y, c[1]);
	return {
		segment(p, q, w) {
			const dx = q[0] - p[0], dz = q[1] - p[1], L = Math.hypot(dx, dz);
			if (L < 0.01) return;
			const nx = (-dz / L) * (w / 2), nz = (dx / L) * (w / 2);
			const a = [p[0] + nx, p[1] + nz], b = [p[0] - nx, p[1] - nz], c = [q[0] - nx, q[1] - nz], d = [q[0] + nx, q[1] + nz];
			tri(a, c, b); tri(a, d, c);
		},
		joint(p, w, n = 8) {
			for (let i = 0; i < n; i++) {
				const a0 = (i / n) * Math.PI * 2, a1 = ((i + 1) / n) * Math.PI * 2;
				tri(p, [p[0] + Math.cos(a1) * w / 2, p[1] + Math.sin(a1) * w / 2], [p[0] + Math.cos(a0) * w / 2, p[1] + Math.sin(a0) * w / 2]);
			}
		},
		geometry() {
			if (!pos.length) return null;
			const g = new THREE.BufferGeometry();
			g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
			const n = new Float32Array(pos.length);
			for (let i = 1; i < n.length; i += 3) n[i] = 1;
			g.setAttribute("normal", new THREE.BufferAttribute(n, 3));
			return g;
		}
	};
}

const offsetLine = (pts, d) =>
	pts.map((p, i) => {
		const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)];
		const dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz) || 1;
		return [p[0] - (dz / L) * d, p[1] + (dx / L) * d];
	});

const flatGeo = (shapes, y) => {
	if (!shapes.length) return null;
	const g = new THREE.ShapeGeometry(shapes);
	g.rotateX(-Math.PI / 2);
	g.translate(0, y, 0);
	return g;
};

/* ---------------- main ---------------- */
/**
 * @param {object} site  { lat, lng, frontBearing, offset, radius, excludeRadius, trees }
 * @param {object} [o]   { skip(x, z, r) -> true to leave a building out (e.g. keep the view corridor open) }
 * @returns {Promise<{buildings, roads, roadLines, green, water, trees: Float32Array}>}
 *          trees = [x, z, scale, rotation] per tree; every geometry may be null if the area has none
 */
export async function loadRealSurroundings(site, o = {}) {
	if (!Number.isFinite(site.lat) || !Number.isFinite(site.lng) || Math.abs(site.lat) > 85 || Math.abs(site.lng) > 180) {
    throw new Error('Valid site latitude and longitude are required');
  }
  const radius = Math.min(2000, Math.max(50, site.radius ?? 900)), exclude = site.excludeRadius ?? 30;
	const project = makeProjector(site);
	const tiles = await loadTiles(site.lat, site.lng, radius + 50, o.signal);

	const buildings = [], greenShapes = [], greenRings = [], waterShapes = [];
	const roads = stripBuilder(0.3), lines = stripBuilder(0.45);

	for (const { x: tx, y: ty, tile } of tiles) {
		const toLocal = (ext) => (p) => project(t2lon(tx + p.x / ext), t2lat(ty + p.y / ext));

		const each = (name, fn) => {
			const layer = tile.layers[name];
			if (!layer) return;
			for (let i = 0; i < layer.length; i++) fn(layer.feature(i), layer.extent);
		};

		each("building", (f, ext) => {
			const p = f.properties;
			if (p.hide_3d) return;
			for (const poly of polygons(f)) {
				if (!owned(poly[0], ext)) continue;
				const rings = poly.map((r) => r.map(toLocal(ext)));
				const [cx, cz] = centroid(rings[0]);
				const r = Math.hypot(cx, cz);
				if (r > radius || r < exclude || inRing(0, 0, rings[0])) continue;
				if (o.skip && o.skip(cx, cz, 6)) continue;
				const minH = Math.max(0, +p.render_min_height || 0);
				const h = Math.max(+p.render_height || +p.height || 12, 12, minH + 3);
				const g = new THREE.ExtrudeGeometry(shapeFrom(rings), { depth: h - minH, bevelEnabled: false });
				g.rotateX(-Math.PI / 2);
				g.translate(0, minH, 0);
				g.deleteAttribute("uv");
				buildings.push(g);
			}
		});

		each("transportation", (f, ext) => {
			const w = ROAD_WIDTH[f.properties.class];
			if (!w || f.properties.brunnel === "tunnel") return;
			const lit = LIT_ROADS.has(f.properties.class);
			for (const line of f.loadGeometry()) {
				const pts = line.map(toLocal(ext));
				const keep = line.map((p) => p.x >= 0 && p.x < ext && p.y >= 0 && p.y < ext);
				for (let i = 0; i < pts.length - 1; i++) {
					if (!keep[i] && !keep[i + 1]) continue;
					if (Math.hypot(pts[i][0], pts[i][1]) > radius + 100) continue;
					roads.segment(pts[i], pts[i + 1], w);
				}
				pts.forEach((p, i) => keep[i] && Math.hypot(p[0], p[1]) < radius + 100 && roads.joint(p, w));
				if (lit && w >= 7) {
					for (const side of [1, -1]) {
						const e = offsetLine(pts, side * (w / 2 - 1.2));
						for (let i = 0; i < e.length - 1; i++) if ((keep[i] || keep[i + 1]) && Math.hypot(e[i][0], e[i][1]) < radius + 100) lines.segment(e[i], e[i + 1], 0.5);
					}
				}
			}
		});

		const flat = (name, test, shapes, rings) =>
			each(name, (f, ext) => {
				if (!test(f.properties)) return;
				for (const poly of polygons(f)) {
					if (!owned(poly[0], ext)) continue;
					const rs = poly.map((r) => r.map(toLocal(ext)));
					const [cx, cz] = centroid(rs[0]);
					if (Math.hypot(cx, cz) > radius + 300) continue;
					shapes.push(shapeFrom(rs));
					if (rings) rings.push(rs);
				}
			});
		flat("park", () => true, greenShapes, greenRings);
		flat("landcover", (p) => GREEN.has(p.class) || GREEN.has(p.subclass), greenShapes, greenRings);
		flat("landuse", (p) => GREEN.has(p.class), greenShapes, greenRings);
		flat("water", (p) => p.brunnel !== "tunnel", waterShapes);
	}

	// trees inside real green areas
	const trees = [];
	if (site.trees !== false) {
		const MAX = 1600;
		for (const rs of greenRings) {
			let minX = Infinity, maxX = -Infinity, minZ = Infinity, maxZ = -Infinity;
			rs[0].forEach(([x, z]) => { minX = Math.min(minX, x); maxX = Math.max(maxX, x); minZ = Math.min(minZ, z); maxZ = Math.max(maxZ, z); });
			const n = Math.min(200, Math.floor(((maxX - minX) * (maxZ - minZ)) / 420));
			let placed = 0;
			for (let k = 0; k < n * 3 && placed < n && trees.length / 4 < MAX; k++) {
				const x = minX + Math.random() * (maxX - minX), z = minZ + Math.random() * (maxZ - minZ);
				const r = Math.hypot(x, z);
				if (r > radius || r < exclude + 25) continue;
				if (!inRing(x, z, rs[0]) || rs.slice(1).some((h) => inRing(x, z, h))) continue;
				trees.push(x, z, 0.8 + Math.random() * 0.7, Math.random() * 6);
				placed++;
			}
		}
	}

	const merged = buildings.length ? mergeGeometries(buildings, false) : null;
	buildings.forEach((g) => g.dispose());

	return {
		buildings: merged,
		roads: roads.geometry(),
		roadLines: lines.geometry(),
		green: flatGeo(greenShapes, 0.18),
		water: flatGeo(waterShapes, 0.08),
		trees: new Float32Array(trees)
	};
}


import { NodeIO, Document } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { center, weld, simplify, meshopt, prune } from '@gltf-transform/functions';
import { MeshoptSimplifier, MeshoptEncoder } from 'meshoptimizer';
await MeshoptSimplifier.ready; await MeshoptEncoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.encoder': MeshoptEncoder });
const src = await io.read('Building.glb');

const A_GLASS = +(process.argv[2] || 0.8);
const CLASSES = {
  ground:      { color: '#8E8B84' },
  paving:      { color: '#B9B4AA' },
  slab:        { color: '#E6DFD1' },
  glass:       { color: '#16202B', metal: 0.0, rough: 0.45 },
  frame:       { color: '#E8E1D3' },
  amenity:     { color: '#2C3B45', metal: 0.1, rough: 0.4 },
  podiumPanel: { color: '#3B2C24' },
  podiumFin:   { color: '#6B4528', metal: 0.1, rough: 0.6 },
  shopGlass:   { color: '#7A5530', emissive: '#8A5420', metal: 0.0, rough: 0.4 },
  shopFrame:   { color: '#2B231C' },
  crownPanel:  { color: '#2E2622' },
  crownFin:    { color: '#9C6E3E', metal: 0.15, rough: 0.6 },
  gold:        { color: '#E2B86C', metal: 0.3, rough: 0.45, emissive: '#7A5521' },
  green:       { color: '#5E7F4B' },
};
const DROP = /^(Box|crp_Rectangle|Down Light|Playroom)/;
const buckets = Object.fromEntries(Object.keys(CLASSES).map(k => [k, { pos: [], idx: [] }]));
const stats = Object.fromEntries(Object.keys(CLASSES).map(k => [k, 0]));
let yMin = Infinity;

function classify(name, y, ny, area, x, z) {
  const inside = x > 372 && x < 428.5 && z > -25.5 && z < 2.5;
  if (/^Text/.test(name) || /Diamond/.test(name)) return 'gold';
  if (/^ChamferBox/.test(name)) return 'green';
  if (Math.abs(ny) > 0.7) return y < 0.6 ? (inside ? 'ground' : 'paving') : 'slab';
  if (y > 125.5) return area > 2 ? 'crownPanel' : 'crownFin';
  if (y > 33.4)  return area > A_GLASS ? 'glass' : 'frame';
  if (y > 28.0)  return area > 1.0 ? 'amenity' : 'frame';
  if (y > 12.3)  return area > 4 ? 'podiumPanel' : 'podiumFin';
  if (!inside) return 'paving';
  return area > 1.5 ? 'shopGlass' : 'shopFrame';
}

const nodes = src.getRoot().listNodes().filter(n => n.getMesh());
// base height
for (const n of nodes) { const m = n.getMesh(); if (DROP.test(m.getName() || '')) continue; }
for (const n of nodes) {
  const mesh = n.getMesh(); const name = mesh.getName() || n.getName() || '';
  if (DROP.test(name)) continue;
  const M = n.getWorldMatrix();
  for (const p of mesh.listPrimitives()) {
    if (p.getMode() !== 4) continue;
    const pos = p.getAttribute('POSITION'); const ind = p.getIndices();
    const nv = pos.getCount(); const W = new Float32Array(nv * 3); const v = [0, 0, 0];
    for (let i = 0; i < nv; i++) { pos.getElement(i, v);
      W[i*3]   = M[0]*v[0]+M[4]*v[1]+M[8]*v[2]+M[12];
      W[i*3+1] = M[1]*v[0]+M[5]*v[1]+M[9]*v[2]+M[13];
      W[i*3+2] = M[2]*v[0]+M[6]*v[1]+M[10]*v[2]+M[14]; }
    const n3 = ind ? ind.getCount() : nv;
    const local = {}; // per class: map old vertex -> new
    for (let t = 0; t < n3; t += 3) {
      const a = ind ? ind.getScalar(t) : t, b = ind ? ind.getScalar(t+1) : t+1, c = ind ? ind.getScalar(t+2) : t+2;
      const ux=W[b*3]-W[a*3], uy=W[b*3+1]-W[a*3+1], uz=W[b*3+2]-W[a*3+2], vx=W[c*3]-W[a*3], vy=W[c*3+1]-W[a*3+1], vz=W[c*3+2]-W[a*3+2];
      const cx=uy*vz-uz*vy, cy=uz*vx-ux*vz, cz=ux*vy-uy*vx; const len=Math.hypot(cx,cy,cz); if (len < 1e-9) continue;
      const area = len/2, ny = cy/len, y = (W[a*3+1]+W[b*3+1]+W[c*3+1])/3 + 0.3;
      const x = (W[a*3]+W[b*3]+W[c*3])/3, z = (W[a*3+2]+W[b*3+2]+W[c*3+2])/3;
      const k = classify(name, y, ny, area, x, z); stats[k]++;
      const B = buckets[k]; const L = local[k] || (local[k] = new Map());
      for (const vi of [a, b, c]) { let ni = L.get(vi); if (ni === undefined) { ni = B.pos.length / 3; B.pos.push(W[vi*3], W[vi*3+1], W[vi*3+2]); L.set(vi, ni); } B.idx.push(ni); }
    }
  }
}
console.log('triangles per class', JSON.stringify(stats));

const doc = new Document(); const buf = doc.createBuffer();
const scene = doc.createScene('Rajpara'); const root = doc.createNode('RajparaTower'); scene.addChild(root);
const hex = (h) => [1,3,5].map(i => Math.pow(parseInt(h.slice(i,i+2),16)/255, 2.2));
for (const [k, B] of Object.entries(buckets)) {
  if (!B.idx.length) continue;
  const c = CLASSES[k];
  const mat = doc.createMaterial(k).setBaseColorFactor([...hex(c.color), 1]).setMetallicFactor(c.metal ?? 0).setRoughnessFactor(c.rough ?? 0.85);
  if (c.emissive) mat.setEmissiveFactor(hex(c.emissive));
  const P = doc.createAccessor().setType('VEC3').setArray(new Float32Array(B.pos)).setBuffer(buf);
  const I = doc.createAccessor().setType('SCALAR').setArray(B.pos.length/3 > 65535 ? new Uint32Array(B.idx) : new Uint16Array(B.idx)).setBuffer(buf);
  const prim = doc.createPrimitive().setAttribute('POSITION', P).setIndices(I).setMaterial(mat);
  root.addChild(doc.createNode(k).setMesh(doc.createMesh(k).addPrimitive(prim)));
}
await doc.transform(center({ pivot: 'below' }), weld(), simplify({ simplifier: MeshoptSimplifier, ratio: 0.4, error: 0.0004 }), prune(), meshopt({ encoder: MeshoptEncoder, level: 'medium' }));
await io.write(process.argv[3] || 'rajpara_tower_color.glb', doc);

import * as THREE from 'three';

const validRange = range => Array.isArray(range) && range.length === 2 && range.every(Number.isFinite) && range[1] > range[0];

const soft = (x) => 0.5 - 0.5 * Math.cos(2 * Math.PI * x); // 0 -> 1 -> 0, eased in and out

// Build an even floor list when you only know the tower's size.
export function makeFloors({ bottom, top, count, footprint, podium = null }) {
  if (!Number.isFinite(bottom) || !Number.isFinite(top) || top <= bottom || !Number.isInteger(count) || count < 1 || !validRange(footprint?.x) || !validRange(footprint?.z) || (podium && (!Number.isFinite(podium.top) || !validRange(podium.x) || !validRange(podium.z)))) throw new Error('makeFloors: invalid floor count or bounds');
  const h = (top - bottom) / count;
  return Array.from({ length: count }, (_, i) => {
    const b = bottom + i * h;
    const fp = podium && b + h / 2 < podium.top ? podium : footprint;
    return { bottom: b, top: b + h, x: fp.x, z: fp.z };
  });
}

export function createTowerRipple({
  scene,
  floors = [],
  color = '#e7be6e',
  edgeColor = '#f6d68c',
  fill = 0.24,         // peak fill opacity (reference: 0.24)
  edge = 0.75,         // peak outline opacity (reference: 0.75)
  duration = 0.9,      // one floor: fade in + out (s)
  stagger = 0.045,     // delay between floors (s)
  pause = 1.4,         // rest at the top before the next wave (s)
  margin = 0.15,       // push the shell this far out from the facade (world units)
  startDelay = 1,      // first wave starts after this many seconds
}) {
  if (![duration, stagger, pause, startDelay, margin].every(Number.isFinite) || duration <= 0 || stagger < 0 || pause < 0 || startDelay < 0 || margin < 0) throw new Error('createTowerRipple: invalid timing or margin');
  if (!Array.isArray(floors) || floors.some(f => !f || !Number.isFinite(f.bottom) || !Number.isFinite(f.top) || f.top <= f.bottom || !validRange(f.x) || !validRange(f.z))) throw new Error('createTowerRipple: invalid floor bounds');
  const sorted = [...floors].sort((a, b) => a.bottom - b.bottom);
  const group = new THREE.Group();
  group.name = 'TowerRipple';
  scene.add(group);

  const geo = new THREE.BoxGeometry(1, 1, 1);
  const shells = sorted.map((f) => {
    const mat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      toneMapped: false,
      fog: false,
      side: THREE.DoubleSide,
      uniforms: {
        uI: { value: 0 },
        uFill: { value: new THREE.Color(color) },
        uEdge: { value: new THREE.Color(edgeColor) },
        uFillA: { value: fill },
        uEdgeA: { value: edge },
      },
      vertexShader: /* glsl */ `
        varying vec2 vUv; varying vec3 vN;
        void main(){ vUv = uv; vN = normal;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
      fragmentShader: /* glsl */ `
        uniform float uI; uniform vec3 uFill; uniform vec3 uEdge; uniform float uFillA; uniform float uEdgeA;
        varying vec2 vUv; varying vec3 vN;
        void main(){
          if (uI < 0.002 || abs(vN.y) > 0.5) discard;           // only the four walls
          vec2 d = min(vUv, 1.0 - vUv) / max(fwidth(vUv), vec2(0.00001));           // distance to face border in pixels
          float line = 1.0 - smoothstep(0.6, 1.6, min(d.x, d.y)); // ~1 px outline, crisp at any zoom
          vec3 col = mix(uFill, uEdge, line);
          float a = mix(uFillA, uEdgeA, line) * uI;
          gl_FragColor = vec4(col, a);
          #include <colorspace_fragment>
        }`,
    });
    const m = new THREE.Mesh(geo, mat);
    m.scale.set(f.x[1] - f.x[0] + margin * 2, f.top - f.bottom, f.z[1] - f.z[0] + margin * 2);
    m.position.set((f.x[0] + f.x[1]) / 2, (f.bottom + f.top) / 2, (f.z[0] + f.z[1]) / 2);
    m.renderOrder = 30;
    m.frustumCulled = false;
    m.visible = false;
    group.add(m);
    return m;
  });

  const cycle = duration + stagger * Math.max(0, shells.length - 1) + pause;
  let paused = false, disposed = false;

  function update(time) {
    if (paused || disposed || !Number.isFinite(time)) return;
    const t = time - startDelay;
    const local = t < 0 ? -1 : t % cycle;
    for (let i = 0; i < shells.length; i++) {
      const x = (local - i * stagger) / duration;
      const intensity = x > 0 && x < 1 ? soft(x) : 0;
      shells[i].material.uniforms.uI.value = intensity;
      shells[i].visible = intensity >= 0.002;
    }
  }

  return {
    object: group,
    update,
    pause() { paused = true; shells.forEach(s => { s.material.uniforms.uI.value = 0; s.visible = false; }); },
    resume() { paused = false; },
    setVisible(v) { group.visible = v; },
    dispose() {
      if (disposed) return;
      disposed = true;
      scene.remove(group);
      geo.dispose();
      shells.forEach((s) => s.material.dispose());
      group.clear();
    },
  };
}


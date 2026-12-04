import * as THREE from 'three';
import { gsap } from 'gsap';
import { createFlatTravelTimeline } from './flatTravelTimeline.js';
import { radarHeading, horizontalFieldOfView } from './panoramaRadar.js';

// ---------------------------------------------------------------- helpers
const easeInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const easeOut = (t) => 1 - Math.pow(1 - t, 3);
const clamp01 = (t) => Math.min(1, Math.max(0, t));
const sub = (raw, a, b) => clamp01((raw - a) / (b - a)); // remap part of a timeline to 0..1

function animate(duration, onUpdate, cancelled) {
  return new Promise((resolve) => {
    const start = performance.now();
    const step = (now) => {
      if (cancelled()) { resolve(); return; }
      const raw = Math.min(1, (now - start) / duration);
      onUpdate(raw);
      if (raw < 1) requestAnimationFrame(step);
      else resolve();
    };
    requestAnimationFrame(step);
  });
}

function cloneWithClipping(src, planes) {
  const copy = src.clone(true);
  const cache = new Map();
  const convert = (m) => {
    if (!cache.has(m)) {
      const n = m.clone();
      n.clippingPlanes = planes;
      n.clipShadows = true;
      n.side = THREE.DoubleSide;
      cache.set(m, n);
    }
    return cache.get(m);
  };
  copy.traverse((o) => {
    if (o.isMesh) o.material = Array.isArray(o.material) ? o.material.map(convert) : convert(o.material);
  });
  return copy;
}

function wrapAtWorldTransform(obj, ref, scene) {
  const wrap = new THREE.Group();
  ref.updateMatrixWorld(true);
  ref.matrixWorld.decompose(obj.position, obj.quaternion, obj.scale);
  wrap.add(obj);
  scene.add(wrap);
  return wrap;
}

function bandFootprint(root, y0, y1) {
  const v = new THREE.Vector3();
  let minX = Infinity, minZ = Infinity, maxX = -Infinity, maxZ = -Infinity;
  root.updateMatrixWorld(true);
  root.traverse((o) => {
    if (!o.isMesh || !o.geometry?.attributes?.position) return;
    const pos = o.geometry.attributes.position;
    const stride = Math.max(1, Math.floor(pos.count / 30000));
    for (let i = 0; i < pos.count; i += stride) {
      v.fromBufferAttribute(pos, i).applyMatrix4(o.matrixWorld);
      if (v.y < y0 || v.y > y1) continue;
      minX = Math.min(minX, v.x); maxX = Math.max(maxX, v.x);
      minZ = Math.min(minZ, v.z); maxZ = Math.max(maxZ, v.z);
    }
  });
  return Number.isFinite(minX) ? { x: [minX, maxX], z: [minZ, maxZ] } : null;
}

function safeUrl(u) {
  return /%[0-9a-f]{2}/i.test(u) ? u : encodeURI(u);
}

function hotspotTexture(label = '') {
  const canvas = document.createElement('canvas');
  canvas.width = 512; canvas.height = 320;
  const ctx = canvas.getContext('2d');
  const halo = ctx.createRadialGradient(256, 106, 50, 256, 106, 104);
  halo.addColorStop(0, 'rgba(176,141,87,.32)'); halo.addColorStop(1, 'rgba(176,141,87,0)');
  ctx.fillStyle = halo; ctx.beginPath(); ctx.arc(256, 106, 104, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,.6)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(256, 106, 77, 0, Math.PI * 2); ctx.stroke();
  const face = ctx.createLinearGradient(210, 40, 300, 170);
  face.addColorStop(0, '#365947'); face.addColorStop(1, '#142a21');
  ctx.shadowColor = 'rgba(0,0,0,.3)'; ctx.shadowBlur = 18; ctx.shadowOffsetY = 6;
  ctx.fillStyle = face; ctx.beginPath(); ctx.arc(256, 106, 65, 0, Math.PI * 2); ctx.fill();
  ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
  ctx.lineWidth = 5; ctx.strokeStyle = '#cfaf77'; ctx.stroke();
  ctx.lineWidth = 7; ctx.strokeStyle = '#fff'; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  for (const y of [91, 117]) {
    ctx.beginPath(); ctx.moveTo(234, y + 10); ctx.lineTo(256, y - 10); ctx.lineTo(278, y + 10); ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(207,175,119,.75)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(256, 184); ctx.lineTo(256, 211); ctx.stroke();
  ctx.font = '600 30px system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  const width = Math.min(480, ctx.measureText(label).width + 64);
  ctx.shadowColor = 'rgba(0,0,0,.28)'; ctx.shadowBlur = 14; ctx.shadowOffsetY = 4;
  ctx.fillStyle = 'rgba(24,47,37,.96)';
  ctx.beginPath(); ctx.roundRect(256 - width / 2, 217, width, 62, 31); ctx.fill();
  ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
  ctx.strokeStyle = 'rgba(207,175,119,.75)'; ctx.lineWidth = 2; ctx.stroke();
  ctx.fillStyle = '#fffaf0'; ctx.fillText(label, 256, 249, width - 40);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

// ---------------------------------------------------------------- main
export function createFlatTour({
  scene,
  camera,
  renderer,
  controls = null,
  building,
  floor = {},
  flatRect = null,
  rooms,
  id = "apartment",
  title = "Apartment",
  storageKey = null,
  map = null,
  panoramaOnly = false,
  panoramaDive = false,
  maxTextureSize = Infinity,
  textureCacheSize = Infinity,
  startRoom = 0,
  panoFov = 75,
  autoRotate = true,
  rotationSpeed = 3,
  lift = null,
  speed = 1,
  requestRender = null,
}) {
  let disposed = false;
  let travelTimeline = null, finishTravel = null;
  const reduceMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
  const tween = (duration, update) => animate(duration, update, () => disposed);
  const clippingBefore = renderer.localClippingEnabled;
  if (!rooms?.length) throw new Error('createFlatTour: pass at least one room with an image');
  renderer.localClippingEnabled = true;
  building.updateMatrixWorld(true);
  const ms = (t) => t / speed;
  const diveTime = (duration) => ms(duration * (renderer.domElement.clientWidth < 760 ? 0.65 : 1));
  const canvas = renderer.domElement;
  // The requested panorama rotation is independent of shorter transition / pulse effects.
  let rotationEnabled = !!autoRotate;
  let resumeRotationAt = 0, lastFrame = performance.now(), hoveredHotspot = null;
  const pauseRotation = () => { resumeRotationAt = performance.now() + 3000; };

  // ---- geometry of the floor being opened
  const bbox = new THREE.Box3().setFromObject(building);
  const bsize = bbox.getSize(new THREE.Vector3());
  let fb = floor.bottom, ft = floor.top;
  if (fb == null || ft == null) {
    const count = floor.count ?? 20;
    const h = bsize.y / count;
    fb = bbox.min.y + (floor.index ?? Math.floor(count / 2)) * h;
    ft = fb + h;
  }
  const H = ft - fb;
  const floorFp = bandFootprint(building, fb + H * 0.1, ft - H * 0.1) ??
    { x: [bbox.min.x, bbox.max.x], z: [bbox.min.z, bbox.max.z] };
  const fp = flatRect ?? floorFp;
  const W = fp.x[1] - fp.x[0], D = fp.z[1] - fp.z[0];
  const maxDim = Math.max(floorFp.x[1] - floorFp.x[0], floorFp.z[1] - floorFp.z[0]);
  const flatCenter = new THREE.Vector3((fp.x[0] + fp.x[1]) / 2, fb, (fp.z[0] + fp.z[1]) / 2);
  const floorCenter = new THREE.Vector3((floorFp.x[0] + floorFp.x[1]) / 2, (fb + ft) / 2, (floorFp.z[0] + floorFp.z[1]) / 2);
  const liftBy = lift ?? Math.max(H * 6, maxDim * 1.2);

  // ---- split pieces
  const lowerPlane = new THREE.Plane(new THREE.Vector3(0, -1, 0), fb);
  const upperPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -ft);
  let lowerWrap, upperWrap, floorGroup, built = false;

  // ---- panorama spheres (follow the camera, drawn on top of everything)
  const sphereGeo = new THREE.SphereGeometry(1, 72, 48);
  sphereGeo.scale(-1, 1, 1);
  const makeSphere = (order) => {
    const m = new THREE.Mesh(sphereGeo, new THREE.MeshBasicMaterial({
      transparent: true, opacity: 0, depthTest: false, depthWrite: false, toneMapped: false, fog: false,
    }));
    // Match 67Avenue: zoom the outgoing panorama without changing the camera FOV.
    const zoom = { value: 1 };
    m.userData.zoom = zoom;
    m.material.onBeforeCompile = shader => {
      shader.uniforms.roomZoom = zoom;
      shader.vertexShader = 'uniform float roomZoom;\n' + shader.vertexShader.replace(
        '#include <project_vertex>', '#include <project_vertex>\ngl_Position.xy *= roomZoom;',
      );
    };
    m.material.customProgramCacheKey = () => 'rajpara-room-zoom';
    m.renderOrder = order;
    m.frustumCulled = false;
    m.userData.hotspots = [];
    return m;
  };
  const pano = new THREE.Group();
  let front = makeSphere(10000), back = makeSphere(10001);
  pano.add(front, back);
  pano.visible = false;
  scene.add(pano);
  const syncPano = () => {
    pano.position.copy(camera.position);
    pano.scale.setScalar(Math.sqrt(camera.near * camera.far));
  };
  const setSphereOpacity = (s, o) => {
    s.material.opacity = o;
    s.visible = o > 0.001;
    s.userData.hotspots.forEach((h) => (h.material.opacity = o));
  };

  // ---- textures
  const texCache = new Map();
  const maxAniso = renderer.capabilities?.getMaxAnisotropy?.() ?? 1;
  function loadPano(i) {
    const url = rooms[i].image;
    if (!texCache.has(url)) {
      texCache.set(url, new THREE.TextureLoader().loadAsync(safeUrl(url)).then((t) => {
        if (disposed) { t.dispose(); return t; }
        const limit = Math.min(maxTextureSize, renderer.capabilities?.maxTextureSize ?? Infinity);
        if (t.image?.width > limit) {
          const resized = document.createElement('canvas');
          resized.width = limit; resized.height = Math.max(1, Math.round(t.image.height * limit / t.image.width));
          resized.getContext('2d').drawImage(t.image, 0, 0, resized.width, resized.height);
          t.image = resized; t.needsUpdate = true;
        }
        t.colorSpace = THREE.SRGBColorSpace;
        t.anisotropy = maxAniso;
        t.generateMipmaps = false;
        t.minFilter = THREE.LinearFilter;
        renderer.initTexture?.(t); // upload now so the crossfade doesn't stutter
        return t;
      }).catch(error => { texCache.delete(url); throw error; }));
    }
    return texCache.get(url);
  }

  async function trimPanoCache() {
    if (texCache.size <= textureCacheSize) return;
    for (const [url, pending] of texCache) {
      if (disposed || texCache.size <= textureCacheSize) return;
      try {
        const texture = await pending;
        // Keep both crossfade layers alive; only evict panoramas no longer in use.
        if (!disposed && texCache.get(url) === pending && texture !== front.material.map && texture !== back.material.map) {
          texCache.delete(url); texture.dispose();
        }
      } catch { /* Failed loads remove themselves from the cache. */ }
    }
  }

  // Put room i on a sphere, rotated so its opening view faces where the camera is looking.
  const fwd = new THREE.Vector3();
  function dressSphere(s, i, tex) {
    s.material.map = tex;
    s.material.needsUpdate = true;
    camera.getWorldDirection(fwd);
    const a0 = 2 * Math.PI * (0.5 + (rooms[i].yaw ?? 0) / 360);
    s.rotation.y = a0 - Math.atan2(fwd.z, fwd.x);
    refreshHotspots(s, i);
  }

  function refreshHotspots(s, i) {
    s.userData.hotspots.forEach((h) => { s.remove(h); h.material.map.dispose(); h.material.dispose(); });
    s.userData.hotspots = [];
    for (const link of rooms[i].links ?? []) {
      const a = 2 * Math.PI * (0.5 + (link.yaw ?? 0) / 360);
      const p = THREE.MathUtils.degToRad(link.pitch ?? -10);
      const spr = new THREE.Sprite(new THREE.SpriteMaterial({
        map: hotspotTexture(link.label ?? rooms[link.to]?.name), transparent: true, depthTest: false, depthWrite: false, opacity: s.material.opacity,
      }));
      spr.position.set(Math.cos(a) * Math.cos(p), Math.sin(p), Math.sin(a) * Math.cos(p)).multiplyScalar(0.6);
      spr.userData.baseScale = [0.17, 0.10625];
      spr.scale.set(0.17, 0.10625, 1);
      spr.renderOrder = 10002;
      spr.userData.to = link.to;
      s.add(spr);
      s.userData.hotspots.push(spr);
    }
  }

  // Exterior dive target. No plan image or invented room dots are rendered.
  const roomToWorld = (at = [0.5, 0.5]) => new THREE.Vector3(
    flatCenter.x + (at[0] - 0.5) * W, fb, flatCenter.z + (at[1] - 0.5) * D,
  );

  async function build() {
    if (built || disposed) return;
    lowerWrap = wrapAtWorldTransform(cloneWithClipping(building, [lowerPlane]), building, scene);
    upperWrap = wrapAtWorldTransform(cloneWithClipping(building, [upperPlane]), building, scene);

    lowerWrap.visible = upperWrap.visible = false;
    const capMat = new THREE.MeshStandardMaterial({ color: 0xe6e0d6, roughness: 0.9 });
    const capGeo = new THREE.BoxGeometry(floorFp.x[1] - floorFp.x[0], H * 0.06, floorFp.z[1] - floorFp.z[0]);
    const lowCap = new THREE.Mesh(capGeo, capMat);
    lowCap.position.set(floorCenter.x, fb - H * 0.03, floorCenter.z);
    lowerWrap.add(lowCap);
    const upCap = new THREE.Mesh(capGeo, capMat);
    upCap.position.set(floorCenter.x, ft + H * 0.03, floorCenter.z);
    upperWrap.add(upCap);

    floorGroup = new THREE.Group();
    const slab = new THREE.Mesh(new THREE.BoxGeometry(W, H * 0.06, D),
      new THREE.MeshStandardMaterial({ color: 0xf5f2ec, roughness: 0.9, transparent: true, opacity: 0 }));
    slab.position.copy(flatCenter);
    floorGroup.add(slab);
    floorGroup.visible = false;
    scene.add(floorGroup);
    lowerWrap.visible = upperWrap.visible = false;
    built = true;
  }
  const setFloorOpacity = (o) => floorGroup.traverse((m) => m.material && (m.material.opacity = o));

  // ---- camera state
  const lookAtPt = new THREE.Vector3();
  const currentTarget = () => {
    camera.getWorldDirection(fwd);
    return camera.position.clone().addScaledVector(fwd, Math.max(H, camera.position.distanceTo(lookAtPt) || H));
  };
  const setFov = (f) => { camera.fov = f; camera.updateProjectionMatrix(); };
  const blur = (px) => { canvas.style.filter = px > 0.05 ? `blur(${px.toFixed(2)}px)` : ''; };

  async function flyTo(pos, target, duration, fov = null) {
    const p0 = camera.position.clone(), t0 = currentTarget(), f0 = camera.fov;
    await tween(ms(duration), (raw) => {
      const e = easeInOut(raw);
      camera.position.lerpVectors(p0, pos, e);
      lookAtPt.lerpVectors(t0, target, e);
      camera.lookAt(lookAtPt);
      if (fov != null) setFov(f0 + (fov - f0) * e);
      requestRender?.();
    });
    if (disposed) return;
  }

  const sideDir = () => {
    const d = new THREE.Vector3(saved.pos.x - floorCenter.x, 0, saved.pos.z - floorCenter.z);
    return d.lengthSq() < 1e-6 ? d.set(0, 0, 1) : d.normalize();
  };
  const dollhouseView = () => ({
    pos: flatCenter.clone().addScaledVector(sideDir(), maxDim * 0.8).add(new THREE.Vector3(0, Math.min(maxDim * 0.9, liftBy * 0.7), 0)),
    target: flatCenter.clone(),
  });

  // ---- panorama look controls (drag / inertia / wheel zoom / hotspot click)
  let yaw = 0, pitch = 0, vYaw = 0, vPitch = 0, fovTarget = panoFov, fovLocked = false;
  let dragging = false, downX = 0, downY = 0, lastX = 0, lastY = 0, moved = 0;
  const euler = new THREE.Euler(0, 0, 0, 'YXZ');
  const raycaster = new THREE.Raycaster();

  function readYawPitch() {
    euler.setFromQuaternion(camera.quaternion, 'YXZ');
    yaw = euler.y; pitch = euler.x; vYaw = vPitch = 0;
  }
  const onDown = (e) => {
    if (status !== 'pano') return;
    pauseRotation(); hoveredHotspot = null;
    dragging = true; moved = 0;
    downX = lastX = e.clientX; downY = lastY = e.clientY;
    canvas.setPointerCapture?.(e.pointerId);
    e.stopPropagation();
  };
  const onMove = (e) => {
    if (!dragging) {
      if (e.target !== canvas) { hoveredHotspot = null; return; }
      if (status !== 'pano' || markerMode || travelTimeline) return;
      const rect = canvas.getBoundingClientRect();
      camera.updateMatrixWorld(true); front.updateWorldMatrix(true, true);
      raycaster.setFromCamera(new THREE.Vector2((e.clientX - rect.left) / rect.width * 2 - 1, -(e.clientY - rect.top) / rect.height * 2 + 1), camera);
      hoveredHotspot = raycaster.intersectObjects(front.userData.hotspots, false)[0]?.object ?? null;
      canvas.style.cursor = hoveredHotspot ? 'pointer' : 'grab';
      if (hoveredHotspot) pauseRotation();
      return;
    }
    pauseRotation();
    const k = THREE.MathUtils.degToRad(camera.fov) / canvas.clientHeight;
    const dx = e.clientX - lastX, dy = e.clientY - lastY;
    lastX = e.clientX; lastY = e.clientY;
    moved = Math.max(moved, Math.hypot(e.clientX - downX, e.clientY - downY));
    vYaw = dx * k; vPitch = dy * k;
    yaw += vYaw; pitch += vPitch;
  };
  const onLeave = () => { hoveredHotspot = null; pauseRotation(); };
  canvas.addEventListener("pointerleave", onLeave);
  const onCancel = () => { dragging = false; vYaw = vPitch = 0; };
  canvas.addEventListener("pointercancel", onCancel);
  canvas.addEventListener("lostpointercapture", onCancel);
  const onUp = (e) => {
    if (!dragging) return;
    dragging = false; pauseRotation();
    if (moved < 5 && !markerMode) {
      const r = canvas.getBoundingClientRect();
      raycaster.setFromCamera(new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1), camera);
      const hit = raycaster.intersectObjects(front.userData.hotspots, false)[0];
      if (hit) goTo(hit.object.userData.to);
    }
  };
  const onWheel = (e) => {
    if (travelTimeline || (status !== 'pano' && status !== 'loading')) return;
    e.preventDefault(); pauseRotation();
    fovTarget = THREE.MathUtils.clamp(fovTarget + e.deltaY * 0.04, 35, 95);
  };
  canvas.addEventListener('pointerdown', onDown, true);
  window.addEventListener('pointermove', onMove);
  window.addEventListener('pointerup', onUp);
  canvas.addEventListener('wheel', onWheel, { passive: false });

  let loopId = 0;
  function loop(now = performance.now()) {
    if (disposed) return;
    const elapsed = Math.min(.1, Math.max(0, (now - lastFrame) / 1000));
    lastFrame = now;
    if (!travelTimeline && (status === 'pano' || status === 'loading')) {
      if (!dragging) { yaw += vYaw; pitch += vPitch; vYaw *= 0.92; vPitch *= 0.92; }
      if (status === 'pano' && rotationEnabled && !markerMode && !dragging && now >= resumeRotationAt) {
        // Hover pauses for the same three seconds; it must never lock rotation indefinitely.
        if (hoveredHotspot) { hoveredHotspot = null; canvas.style.cursor = 'grab'; }
        yaw -= THREE.MathUtils.degToRad(rotationSpeed) * elapsed;
      }
      pitch = THREE.MathUtils.clamp(pitch, -1.45, 1.45);
      camera.quaternion.setFromEuler(euler.set(pitch, yaw, 0, 'YXZ'));
      if (!fovLocked && Math.abs(camera.fov - fovTarget) > 0.01) setFov(camera.fov + (fovTarget - camera.fov) * 0.12);
    }
    if (pano.visible && !travelTimeline) front.userData.hotspots.forEach((hotspot, index) => {
      const hover = hotspot === hoveredHotspot ? 1.13 : 1;
      const pulse = reduceMotion ? 1 : 1 + Math.sin(now * .002 + index * .8) * .018;
      const [width, height] = hotspot.userData.baseScale;
      hotspot.scale.set(width * hover * pulse, height * hover * pulse, 1);
    });
    if (pano.visible) { syncPano(); if (roomIndex >= 0 && viewListeners.size) { const view = currentView(); viewListeners.forEach(fn => fn(view)); } }
    requestRender?.();
    loopId = requestAnimationFrame(loop);
  }

  // ---- state
  let status = 'idle', roomIndex = -1, saved = null, busy = false;
  let error = null, markerMode = false, markerTarget = 0;
  rooms = rooms.map(room => ({ ...room, links: (room.links ?? []).map(link => ({ ...link })) }));
  function validLinks(value) {
    return Array.isArray(value) && value.length === rooms.length && value.every(links => Array.isArray(links) && links.length <= 100 && links.every(link =>
      Number.isInteger(link.to) && link.to >= 0 && link.to < rooms.length && Number.isFinite(link.yaw) && Number.isFinite(link.pitch) && Math.abs(link.pitch) <= 90));
  }
  try {
    const stored = storageKey && JSON.parse(localStorage.getItem(storageKey));
    if (validLinks(stored)) stored.forEach((links, i) => { rooms[i].links = links.map(link => ({ ...link, label: rooms[link.to].name })); });
  } catch { /* Storage can be unavailable in private browsing. */ }
  function saveMarkers() {
    try { if (storageKey) localStorage.setItem(storageKey, JSON.stringify(rooms.map(room => room.links))); }
    catch { error = 'Browser storage is unavailable. Export your pointers to keep them.'; }
    if (roomIndex >= 0) refreshHotspots(front, roomIndex);
    set(status);
  }
  const onPlace = e => {
    if (!markerMode || status !== 'pano' || markerTarget === roomIndex) return;
    e.preventDefault(); e.stopPropagation(); vYaw = vPitch = 0;
    const rect = canvas.getBoundingClientRect();
    scene.updateMatrixWorld(true); camera.updateMatrixWorld(true);
    raycaster.setFromCamera(new THREE.Vector2((e.clientX - rect.left) / rect.width * 2 - 1, -(e.clientY - rect.top) / rect.height * 2 + 1), camera);
    const direction = raycaster.ray.direction.clone().applyQuaternion(front.getWorldQuaternion(new THREE.Quaternion()).invert()).normalize();
    const yaw = ((THREE.MathUtils.radToDeg(Math.atan2(direction.z, direction.x)) - 180 + 540) % 360) - 180;
    const pitch = THREE.MathUtils.radToDeg(Math.asin(THREE.MathUtils.clamp(direction.y, -1, 1)));
    rooms[roomIndex].links.push({ to: markerTarget, yaw: +yaw.toFixed(3), pitch: +pitch.toFixed(3), label: rooms[markerTarget].name });
    saveMarkers();
  };
  canvas.addEventListener('dblclick', onPlace, true);
  const listeners = new Set(), viewListeners = new Set();
  const viewDirection = new THREE.Vector3(), viewRotation = new THREE.Quaternion();
  let lastHeading = 0;
  function currentView() {
    camera.getWorldDirection(viewDirection);
    viewDirection.applyQuaternion(front.getWorldQuaternion(viewRotation).invert());
    if (Math.hypot(viewDirection.x, viewDirection.z) > 1e-5) lastHeading = radarHeading(viewDirection);
    return { roomIndex, heading: lastHeading, fov: horizontalFieldOfView(THREE.MathUtils.radToDeg(2 * Math.atan(Math.tan(THREE.MathUtils.degToRad(camera.getEffectiveFOV()) / 2) / front.userData.zoom.value)), camera.aspect) };
  }
  const snapshot = () => ({ status, roomIndex, rooms, error, id, title, map, markerMode, markerTarget, autoRotate: rotationEnabled, traveling: !!travelTimeline });
  const set = (s, i = roomIndex) => { status = s; roomIndex = i; listeners.forEach((fn) => fn(snapshot())); };

  // =========================================================== OPEN
  async function open(first = startRoom) {
    if (disposed || status !== 'idle' || !Number.isInteger(first) || !rooms[first]) return;
    saved = null;
    error = null;
    hoveredHotspot = null; lastFrame = performance.now();
    const openedAt = performance.now();
    set('opening', -1);
    if (panoramaOnly) {
      const texture = await loadPano(first);
      if (disposed) return;
      saved = { pos: camera.position.clone(), target: currentTarget(), fov: camera.fov, near: camera.near, controlsEnabled: controls?.enabled };
      if (controls) controls.enabled = false;
      camera.position.set(0, 0, 0); camera.lookAt(0, 0, -1); setFov(panoFov);
      dressSphere(front, first, texture); setSphereOpacity(front, 1); pano.visible = true;
      readYawPitch(); fovTarget = panoFov; markerTarget = (first + 1) % rooms.length;
      const settle = panoramaDive && !reduceMotion;
      const restingYaw = yaw, restingPitch = pitch;
      if (settle) {
        yaw += 0.16; pitch -= 0.09;
        setFov(panoFov + 30); fovLocked = true;
      }
      pauseRotation(); set('pano', first); syncPano(); loop();
      if (settle) {
        const rotationDeadline = resumeRotationAt;
        const landingActive = () => status === 'pano' && roomIndex === first && !disposed;
        const delay = Math.max(0, diveTime(1150) - (performance.now() - openedAt));
        const duration = diveTime(1150);
        await animate(delay + duration, raw => {
          const progress = clamp01((raw * (delay + duration) - delay) / duration);
          const remaining = 1 - easeOut(progress);
          setFov(panoFov + 30 * remaining);
          if (!dragging && resumeRotationAt === rotationDeadline) {
            yaw = restingYaw + 0.16 * remaining;
            pitch = restingPitch - 0.09 * remaining;
          }
        }, () => !landingActive());
        if (landingActive()) fovLocked = false;
      }
      return;
    }
    const [tex] = await Promise.all([loadPano(first), build()]);
    if (disposed) return;

    saved = {
      pos: camera.position.clone(), target: controls ? controls.target.clone() : currentTarget(),
      fov: camera.fov, near: camera.near, controlsEnabled: controls?.enabled,
    };
    lookAtPt.copy(saved.target);
    if (controls) controls.enabled = false;
    cancelAnimationFrame(loopId);
    loop();

    // 1. turn to face the floor
    const side = sideDir();
    await flyTo(floorCenter.clone().addScaledVector(side, maxDim * 2.4).add(new THREE.Vector3(0, maxDim * 0.35, 0)), floorCenter.clone(), 1300);
    if (disposed) return;

    // 2. split the building, reveal the plan, camera rises over the open floor
    building.visible = false;
    lowerWrap.visible = upperWrap.visible = floorGroup.visible = true;
    const dh = dollhouseView();
    const p0 = camera.position.clone(), t0 = lookAtPt.clone();
    await tween(ms(2000), (raw) => {
      const e = easeInOut(sub(raw, 0, 0.85));
      upperWrap.position.y = liftBy * e;
      upperPlane.constant = -(ft + liftBy * e);
      setFloorOpacity(easeOut(sub(raw, 0.35, 0.9)));
      const c = easeInOut(sub(raw, 0.15, 1));
      camera.position.lerpVectors(p0, dh.pos, c);
      lookAtPt.lerpVectors(t0, dh.target, c);
      camera.lookAt(lookAtPt);
    });
    if (disposed) return;

    camera.near = Math.min(camera.near, H * 0.02);
    camera.updateProjectionMatrix();

    // 3. dive into the first room: curve down to eye level, lens tightens, panorama fades in
    const room = roomToWorld(rooms[first].at);
    const eye = room.clone().add(new THREE.Vector3(0, H * 0.52, 0));
    camera.getWorldDirection(fwd);
    const heading = new THREE.Vector3(fwd.x, 0, fwd.z).normalize();
    const finalLook = eye.clone().addScaledVector(heading, H * 2);
    const ctrl = new THREE.Vector3(eye.x, camera.position.y, eye.z).lerp(camera.position, 0.35);
    const d0 = camera.position.clone(), l0 = lookAtPt.clone(), f0 = camera.fov;
    if (disposed) return;
    let dressed = false;
    await tween(ms(2300), (raw) => {
      const e = easeInOut(raw);
      const u = 1 - e; // quadratic bezier d0 -> ctrl -> eye
      camera.position.set(
        u * u * d0.x + 2 * u * e * ctrl.x + e * e * eye.x,
        u * u * d0.y + 2 * u * e * ctrl.y + e * e * eye.y,
        u * u * d0.z + 2 * u * e * ctrl.z + e * e * eye.z,
      );
      lookAtPt.lerpVectors(l0, finalLook, easeInOut(sub(raw, 0.1, 0.9)));
      camera.lookAt(lookAtPt);
      setFov(f0 + (32 - f0) * easeInOut(sub(raw, 0.45, 1)));
      blur(6 * easeInOut(sub(raw, 0.6, 1)));
      const fade = sub(raw, 0.62, 0.95);
      if (fade > 0 && !dressed) {
        camera.lookAt(finalLook); // align the panorama with the final heading
        dressSphere(front, first, tex);
        camera.lookAt(lookAtPt);
        pano.visible = true;
        syncPano();
        dressed = true;
      }
      setSphereOpacity(front, easeInOut(fade));
    });
    if (disposed) return;
    setSphereOpacity(front, 1);

    // 4. lens opens back up inside the panorama
    readYawPitch();
    fovLocked = true;
    set('loading', first);
    await tween(ms(1200), (raw) => {
      const e = easeOut(raw);
      setFov(32 + (panoFov - 32) * e);
      blur(6 * (1 - e));
      pitch *= 0.9;
    });
    if (disposed) return;
    fovTarget = panoFov;
    fovLocked = false;
    blur(0);
    markerTarget = (first + 1) % rooms.length;
    pauseRotation();
    set('pano', first);
    rooms.forEach((_, i) => { if (i !== first) loadPano(i).catch(() => {}); }); // preload the rest
  }

  // =========================================================== ROOM TO ROOM
  async function goTo(i) {
    if (disposed || busy || status !== 'pano' || !Number.isInteger(i)) return;
    i = ((i % rooms.length) + rooms.length) % rooms.length;
    if (i === roomIndex) return;
    busy = true; error = null; hoveredHotspot = null;
    set('loading', roomIndex);
    let tex;
    try { tex = await loadPano(i); } catch { error = "This room could not load. Please try again."; busy = false; set("pano"); return; }
    if (disposed) return;
    dressSphere(back, i, tex);
    const f0 = camera.fov;
    const lens = { fov: f0, startFov: f0 };
    fovLocked = true; dragging = false; vYaw = vPitch = 0;
    [front, back].forEach(sphere => sphere.userData.hotspots.forEach(h => { h.visible = false; }));
    back.userData.zoom.value = 1;
    await new Promise(resolve => {
      finishTravel = resolve;
      const finish = () => { finishTravel = null; resolve(); };
      travelTimeline = reduceMotion
        ? gsap.timeline({ onComplete: finish }).to(back.material, { opacity: 1, duration: .18, ease: 'sine.inOut' })
        : createFlatTravelTimeline({ lens, material: back.material, startFov: f0, onComplete: finish });
      travelTimeline.eventCallback('onUpdate', () => {
        front.userData.zoom.value = Math.tan(THREE.MathUtils.degToRad(f0) / 2) / Math.tan(THREE.MathUtils.degToRad(lens.fov) / 2);
        back.visible = back.material.opacity > .001;
        requestRender?.();
      });
      travelTimeline.timeScale(speed);
      set(status);
    });
    if (disposed) return;
    travelTimeline = null;
    [front, back] = [back, front];
    front.renderOrder = 10000; back.renderOrder = 10001;
    setSphereOpacity(back, 0);
    back.userData.zoom.value = 1;
    setSphereOpacity(front, 1);
    front.userData.hotspots.forEach(h => { h.visible = true; });
    fovTarget = f0; fovLocked = false;
    readYawPitch();
    busy = false;
    if (markerTarget === i) markerTarget = (i + 1) % rooms.length;
    pauseRotation();
    set('pano', i);
    void trimPanoCache();
  }

  // =========================================================== CLOSE
  async function close() {
    if (busy || status !== 'pano') return;
    busy = true;
    markerMode = false; hoveredHotspot = null; canvas.style.cursor = '';
    set('closing', -1);
    fovLocked = true;
    if (panoramaOnly) {
      if (panoramaDive && !reduceMotion) {
        const startFov = camera.fov;
        await tween(diveTime(780), raw => setFov(startFov + 28 * easeInOut(raw)));
        if (disposed) return;
      }
      pano.visible = false; setSphereOpacity(front, 0); setSphereOpacity(back, 0);
      cancelAnimationFrame(loopId); restoreCamera(); busy = false; fovLocked = false;
      set('idle', -1); requestRender?.(); return;
    }

    // 1. step out of the panorama
    const f0 = camera.fov;
    await tween(ms(800), (raw) => {
      const e = easeInOut(raw);
      setFov(f0 + (f0 * 0.25) * e);
      blur(5 * e);
      setSphereOpacity(front, 1 - e);
    });
    if (disposed) return;
    pano.visible = false;

    // 2. rise back above the floor
    const dh = dollhouseView();
    camera.getWorldDirection(fwd);
    lookAtPt.copy(camera.position).addScaledVector(fwd, H * 2);
    const p0 = camera.position.clone(), l0 = lookAtPt.clone(), fv = camera.fov;
    await tween(ms(1600), (raw) => {
      const e = easeInOut(raw);
      camera.position.lerpVectors(p0, dh.pos, e);
      lookAtPt.lerpVectors(l0, dh.target, e);
      camera.lookAt(lookAtPt);
      setFov(fv + (saved.fov - fv) * e);
      blur(5 * (1 - easeOut(sub(raw, 0, 0.5))));
    });
    if (disposed) return;
    blur(0);
    camera.near = saved.near;
    camera.updateProjectionMatrix();

    // 3. close the building and return to the starting view
    const c0 = camera.position.clone(), t0 = lookAtPt.clone();
    await tween(ms(1900), (raw) => {
      const e = easeInOut(sub(raw, 0, 0.8));
      upperWrap.position.y = liftBy * (1 - e);
      upperPlane.constant = -(ft + liftBy * (1 - e));
      setFloorOpacity(1 - easeOut(sub(raw, 0, 0.4)));
      const c = easeInOut(raw);
      camera.position.lerpVectors(c0, saved.pos, c);
      lookAtPt.lerpVectors(t0, saved.target, c);
      camera.lookAt(lookAtPt);
    });
    if (disposed) return;

    floorGroup.visible = lowerWrap.visible = upperWrap.visible = false;
    building.visible = true;
    setFov(saved.fov);
    cancelAnimationFrame(loopId);
    if (controls) {
      controls.target.copy(saved.target);
      controls.enabled = saved.controlsEnabled ?? true;
      controls.update?.();
    }
    fovLocked = false;
    busy = false;
    requestRender?.();
    set('idle', -1);
  }

  // =========================================================== utilities
  function debugFloors(bins = 200) {
    // Prints the heights with lots of flat surface (= floor slabs). Use them for floor.bottom/top.
    const hist = new Float32Array(bins);
    const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), n = new THREE.Vector3(), ab = new THREE.Vector3();
    building.traverse((o) => {
      if (!o.isMesh) return;
      const pos = o.geometry.attributes.position, idx = o.geometry.index;
      const tri = (idx ? idx.count : pos.count) / 3;
      const stride = Math.max(1, Math.floor(tri / 50000));
      for (let t = 0; t < tri; t += stride) {
        const g = (k) => (idx ? idx.getX(t * 3 + k) : t * 3 + k);
        a.fromBufferAttribute(pos, g(0)).applyMatrix4(o.matrixWorld);
        b.fromBufferAttribute(pos, g(1)).applyMatrix4(o.matrixWorld);
        c.fromBufferAttribute(pos, g(2)).applyMatrix4(o.matrixWorld);
        n.subVectors(c, b).cross(ab.subVectors(a, b));
        const len = n.length();
        if (!len || Math.abs(n.y / len) < 0.9) continue;
        const k = Math.floor((((a.y + b.y + c.y) / 3 - bbox.min.y) / bsize.y) * (bins - 1));
        if (k >= 0 && k < bins) hist[k] += len / 2;
      }
    });
    const max = Math.max(...hist);
    const rows = [];
    hist.forEach((v, k) => v > max * 0.05 && rows.push({ y: +(bbox.min.y + (k / (bins - 1)) * bsize.y).toFixed(2), area: +v.toFixed(1) }));
    console.table(rows);
    return rows;
  }

  function restoreCamera() {
    if (!saved) return;
    camera.position.copy(saved.pos); camera.lookAt(saved.target); camera.near = saved.near; setFov(saved.fov);
    if (controls) { controls.target.copy(saved.target); controls.enabled = saved.controlsEnabled; }
  }
  function dispose() {
    if (disposed) return;
    canvas.removeEventListener('dblclick', onPlace, true); canvas.style.cursor = '';
    disposed = true; travelTimeline?.kill(); travelTimeline = null; finishTravel?.(); finishTravel = null; restoreCamera(); renderer.localClippingEnabled = clippingBefore;
    const shared = new Set(), sharedMaps = new Set(); building.traverse(o => { if (o.geometry) shared.add(o.geometry); if (o.material) [].concat(o.material).forEach(m => { if (m.map) sharedMaps.add(m.map); }); });
    const geos = new Set(), mats = new Set(), maps = new Set();
    [lowerWrap, upperWrap, floorGroup, pano].forEach(root => root?.traverse(o => {
      if (o.geometry && !shared.has(o.geometry)) geos.add(o.geometry);
      if (o.material) [].concat(o.material).forEach(m => { mats.add(m); if (m.map && !sharedMaps.has(m.map)) maps.add(m.map); });
    }));
    geos.forEach(g => g.dispose()); mats.forEach(m => m.dispose()); maps.forEach(t => t.dispose());
    texCache.forEach(p => p.then(t => t.dispose()).catch(() => {}));
    cancelAnimationFrame(loopId);
    canvas.removeEventListener("pointerleave", onLeave);
    canvas.removeEventListener("pointercancel", onCancel);
    canvas.removeEventListener("lostpointercapture", onCancel);
    canvas.removeEventListener('pointerdown', onDown, true);
    window.removeEventListener('pointermove', onMove);
    window.removeEventListener('pointerup', onUp);
    canvas.removeEventListener('wheel', onWheel);
    [lowerWrap, upperWrap, floorGroup, pano].forEach((o) => o && scene.remove(o));
    building.visible = true;
    blur(0);
    listeners.clear(); viewListeners.clear();
  }

  return {
    async open(first) {
      try { await open(first); } catch {
        if (disposed) return;
        error = 'The apartment tour could not load. Please try again.';
        restoreCamera(); [lowerWrap, upperWrap, floorGroup, pano].forEach(o => { if (o) o.visible = false; });
        building.visible = true; busy = false; fovLocked = false; blur(0); set('idle', -1);
      }
    }, close, goTo,
    setAutoRotate(enabled) {
      if (status !== 'pano') return;
      rotationEnabled = !!enabled; hoveredHotspot = null;
      pauseRotation(); vYaw = vPitch = 0; set(status);
    },
    setMarkerMode(enabled, target = markerTarget) {
      if (status !== 'pano') return;
      markerMode = !!enabled; hoveredHotspot = null; pauseRotation();
      if (Number.isInteger(target) && rooms[target]) markerTarget = target;
      canvas.style.cursor = markerMode ? 'crosshair' : '';
      vYaw = vPitch = 0; set(status);
    },
    removeMarker(index) {
      if (status !== 'pano' || !Number.isInteger(index) || !rooms[roomIndex].links[index]) return;
      rooms[roomIndex].links.splice(index, 1); saveMarkers();
    },
    exportMarkers() { return JSON.stringify({ version: 1, apartmentId: id, rooms: rooms.map(room => ({ id: room.id, name: room.name, links: room.links })) }, null, 2); },
    importMarkers(json) {
      if (status !== 'pano') return;
      const data = JSON.parse(json);
      const links = data?.rooms?.map(room => room.links);
      if (data.version !== 1 || data.apartmentId !== id || !validLinks(links) || data.rooms.some((room, i) => room.id !== rooms[i].id)) throw new Error('Choose a pointer file exported for this apartment.');
      links.forEach((items, i) => { rooms[i].links = items.map(link => ({ to: link.to, yaw: link.yaw, pitch: link.pitch, label: rooms[link.to].name })); });
      saveMarkers();
    },
    next: () => goTo(roomIndex + 1),
    prev: () => goTo(roomIndex - 1),
    onChange(fn) { listeners.add(fn); fn(snapshot()); return () => listeners.delete(fn); },
    onView(fn) { viewListeners.add(fn); fn(currentView()); return () => viewListeners.delete(fn); },
    get view() { return currentView(); },
    get state() { return snapshot(); },
    debugFloors, dispose,
    info: { floorBottom: fb, floorTop: ft, floorFootprint: floorFp, flatRect: fp },
  };
}
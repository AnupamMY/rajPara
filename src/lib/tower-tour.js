import { GoldenParticles } from './goldenParticles.js';
import { createTowerRipple } from './towerRipple.js';
import { WINDOW_BUILDING } from '../data/windowFloorShapes.js';
import { APARTMENT_TOURS } from '../data/apartmentTour.js';
import { createFlatTour } from './flatTour.js';
/**
 * Rajpara 3D tour engine
 * ----------------------
 * A full 3D scene around the tower (sky, clouds, city, trees, roads, sun shadows) with:
 *   - an arrival fly-in, orbit by dragging, floor labels and floor hover glow
 *   - scroll-to-fly: scroll down and the camera flies into the floor under the cursor,
 *     through the window, into that floor's 360° panorama. Scroll back out to return.
 *   - Day / Evening / Night with smooth transitions everywhere (sky, light, windows, panorama)
 *
 *   const tour = new TowerTour(containerEl, {
 *     modelUrl: '/models/rajpara_tower_color.glb',
 *     panoramas: { '24': '/pano/floor24.jpg', '32': { day: '/pano/32-day.jpg', night: '/pano/32-night.jpg', yaw: 0 } },
 *     projection: { image: '/renders/eyeLevelFront.jpg', camera: EYE_LEVEL_FRONT_CAMERA },   // opens on your render, then lifts off
 *     time: 'day',
 *     onEnterFloor: (floor) => {}, onExitFloor: () => {}, onHoverFloor: (floor|null) => {},
 *   });
 *   tour.setTime('night'); tour.goToFloor('24'); tour.exitPanorama(); tour.dispose();
 */
import * as THREE from 'three';
import { loadRealSurroundings } from './real-surroundings.js';
import { SITE } from '../data/site.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

/* ================= floors (measured from the model, metres) ================= */
const slab = { G: 0.6, 1: 5.7, 2: 9.1, 3: 12.6, 4: 15.6, 5: 18.7, 6: 21.7, 7: 24.7, 8: 28.0 };
for (let n = 9; n <= 38; n++) slab[n] = +(33.7 + (n - 9) * 3.05).toFixed(2);
slab[39] = 125.2; slab.T = 130.3;
const ORDER = ['G', 1, 2, 3, 4, 5, 6, 7, 8, ...Array.from({ length: 31 }, (_, i) => i + 9), 'T'];
const FP = { podium: { x: [-29.9, 26.2], z: [-11, 16.1] }, amenity: { x: [-24, 19.3], z: [-4.4, 12.8] }, tower: { x: [-29.1, 19.6], z: [-4.7, 14.1] } };
export const FLOORS = ORDER.map((id, i) => {
  const next = ORDER[i + 1];
  const kind = id === 'T' ? 'terrace' : id === 8 ? 'amenity' : (typeof id === 'number' && id >= 9) ? 'residential' : 'podium';
  const fp = kind === 'podium' ? FP.podium : kind === 'amenity' ? FP.amenity : FP.tower;
  return { id: String(id), label: id === 'G' ? 'Ground' : id === 'T' ? 'Terrace' : 'Floor ' + id, kind,
    bottom: slab[id], top: next !== undefined ? slab[next] : 136.6, x: fp.x, z: fp.z };
});

/* ================= time of day ================= */
export const PRESETS = {
  day: { top: '#9ec9ec', horizon: '#dfe6e3', bottom: '#dfe6e3', sun: '#FFF4E2', sunI: 2.7, sunDir: [-0.45, 0.78, 0.5], sunGlow: 0.6,
    hemiSky: '#DDEBFF', hemiGnd: '#7E7462', hemiI: 1.1, fog: '#dfe6e3', cityColor: '#d8d6cf', cloud: '#FFFFFF', cloudO: 0.7, stars: 0, exp: 1.0, env: 0.5,
    lit: 0.0, glow: 0.0, shop: 0.25, gold: 0.15, city: 0.0, street: 0.0, proj: 0.0, projGain: 1.0 },
  evening: { top: '#eea98c', horizon: '#ebd8cc', bottom: '#ebd8cc', sun: '#FFA463', sunI: 1.6, sunDir: [-0.86, 0.16, 0.42], sunGlow: 1.0,
    hemiSky: '#9DB3E0', hemiGnd: '#4A3530', hemiI: 0.75, fog: '#ebd8cc', cityColor: '#c3b5a9', cloud: '#F4B48F', cloudO: 0.55, stars: 0.12, exp: 0.95, env: 0.3,
    lit: 0.2, glow: 0.45, shop: 1.1, gold: 1.0, city: 0.22, street: 0.6, proj: 1.0, projGain: 1.0 },
  night: { top: '#0d1630', horizon: '#222a40', bottom: '#222a40', sun: '#9FB4FF', sunI: 0.45, sunDir: [0.35, 0.75, 0.3], sunGlow: 0.15,
    hemiSky: '#4A5A8C', hemiGnd: '#14131B', hemiI: 0.38, fog: '#222a40', cityColor: '#667488', cloud: '#2E3A5C', cloudO: 0.35, stars: 1, exp: 0.9, env: 0.12,
    lit: 0.32, glow: 0.6, shop: 1.6, gold: 1.7, city: 0.42, street: 1.0, proj: 0.8, projGain: 0.55 },
};

const ease = (k) => (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

export class TowerTour {
  constructor(container, opts = {}) {
    this.el = container; this.disposed = false; this.timers = new Set();
    this.o = Object.assign({ modelUrl: '/models/rajpara_tower_color.glb', modelData: null, panoramas: {}, time: 'day',
      viewFallback: null, defaultFloor: '24', labelFloors: ['T', '32', '28', '24', '20', '16', '11', '8', '3'],
      // photo projection: { image: url, camera: { imageAspect, focal, principal:[x,y], position:[x,y,z] }, startFromPhoto: true }
      projection: null, holdIntro: false }, opts);
    this.reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.mode = 'overview';           // overview | flying | pano
    this.progress = 0; this.targetProgress = 0;
    this.time = this.o.time;
    this.state = JSON.parse(JSON.stringify(PRESETS[this.time]));
    this.uni = { uLit: { value: 0 }, uGlow: { value: 0 }, uCity: { value: 0 }, uStreet: { value: 0 },
      uProjTex: { value: null }, uProjMat: { value: new THREE.Matrix4() }, uProjPos: { value: new THREE.Vector3() },
      uProjMix: { value: 0 }, uProjGain: { value: 1 } };
    this._seed = 11;
    this._build();
    this._loop = this._loop.bind(this);
    this.renderer.setAnimationLoop(this._loop);
  }

  /* ------------------------------------------------------------------ setup */
  _build() {
    const el = this.el;
    if (getComputedStyle(el).position === 'static') el.style.position = 'relative';
    const r = this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    r.setPixelRatio(Math.min(window.devicePixelRatio || 1, 3));
    r.toneMapping = THREE.ACESFilmicToneMapping;
    r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap;
    r.localClippingEnabled = true;
    r.domElement.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;display:block;touch-action:none';
    el.appendChild(r.domElement);

    // overlays (flash + labels + tooltip)
    this.flash = document.createElement('div');
    this.flash.style.cssText = 'position:absolute;inset:0;pointer-events:none;opacity:0;background:radial-gradient(circle at 50% 50%,rgba(255,255,255,.95),rgba(255,248,235,.85) 60%,rgba(255,244,225,.7));transition:opacity .45s ease';
    this.vignette = document.createElement('div');
    this.vignette.style.cssText = 'position:absolute;inset:0;pointer-events:none;opacity:0;background:radial-gradient(circle at 50% 50%,rgba(0,0,0,0) 35%,rgba(10,8,6,.55) 100%)';
    this.labels = document.createElement('div');
    this.labels.style.cssText = 'position:absolute;inset:0;pointer-events:none;transition:opacity .4s';
    el.append(this.vignette, this.labels, this.flash);

    /* ---------- world scene ---------- */
    const scene = this.scene = new THREE.Scene();
    scene.environment = new THREE.PMREMGenerator(r).fromScene(new RoomEnvironment(), 0.04).texture;
    // Keep the nearby neighbourhood clear; haze affects only the far background.
    const mapRadius = Math.min(2000, Math.max(50, (this.o.site || SITE).radius ?? 900));
    scene.fog = new THREE.Fog(this.state.fog, Math.max(1000, mapRadius * 1.2), Math.max(1500, mapRadius * 1.8));
    const cam = this.camera = new THREE.PerspectiveCamera(35, 1, 1, 6000);

    this.hemi = new THREE.HemisphereLight(0xffffff, 0x444444, 1); scene.add(this.hemi);
    const sun = this.sun = new THREE.DirectionalLight(0xffffff, 1);
    sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
    Object.assign(sun.shadow.camera, { left: -240, right: 240, top: 240, bottom: -240, near: 10, far: 1400 });
    sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.6;
    sun.target.position.set(0, 30, 0); scene.add(sun, sun.target);

    this._sky(); this._clouds(); this._stars();
    const n0 = scene.children.length;
    this._ground();
    const n1 = scene.children.length;
    this._city();
    const n2 = scene.children.length;
    this._trees();
    const fake = { ground: scene.children.slice(n0, n1), city: scene.children.slice(n1, n2), trees: scene.children.slice(n2) };
    const site = this.o.site || SITE;
    // Load the real map surroundings by default; the credit overlay is controlled separately.
    if (this.o.realSurroundings !== false && Number.isFinite(site.lat) && Number.isFinite(site.lng)) this._realSurroundings(site, fake);

    /* ---------- floor glow + pick boxes ---------- */
    this.lower = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
    this.upper = new THREE.Plane(new THREE.Vector3(0, -1, 0), 0);
    this.glowMat = new THREE.MeshBasicMaterial({ color: '#FFD994', transparent: true, opacity: 0, depthWrite: false,
      depthFunc: THREE.LessEqualDepth, clippingPlanes: [this.lower, this.upper], toneMapped: false, fog: false });
    this.frameMat = new THREE.LineBasicMaterial({ color: '#FFD994', transparent: true, opacity: 0, toneMapped: false, fog: false });
    this.frame = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(1, 1, 1)), this.frameMat);
    this.frame.visible = false; scene.add(this.frame);
    this.pick = new THREE.Group(); scene.add(this.pick);
    const hidden = new THREE.MeshBasicMaterial({ visible: false });
    FLOORS.filter(fl => !this.o.allowedFloors || this.o.allowedFloors.includes(fl.id)).forEach((fl) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(fl.x[1] - fl.x[0], fl.top - fl.bottom, fl.z[1] - fl.z[0]), hidden);
      m.position.set((fl.x[0] + fl.x[1]) / 2, (fl.bottom + fl.top) / 2, (fl.z[0] + fl.z[1]) / 2);
      m.userData.floor = fl; this.pick.add(m);
    });

    /* ---------- tower model ---------- */
    const loader = new GLTFLoader(); loader.setMeshoptDecoder(MeshoptDecoder);
    const onModel = (g) => {
      if (this.disposed) { this._disposeScene(g.scene); return; }
      const model = this.model = g.scene; this.mats = [];
      model.traverse((o) => {
        if (!o.isMesh) return;
        o.castShadow = true; o.receiveShadow = false;
        const m = o.material; m.fog = false; m.flatShading = true; m.needsUpdate = true; this.mats.push(m);
        this._projected(m, m.name === 'glass');
        if (m.name === 'shopGlass') this.shopMat = m;
        if (m.name === 'gold') this.goldMat = m;
      });
      scene.add(model);
      if (this.o.ripple !== false) {
        this.ripple = createTowerRipple({ scene, floors: FLOORS });
        this.ripple.pause(); this._rippleActive = false;
      }
      this.glowModel = model.clone(true); this.glowModel.visible = false;
      this.glowModel.traverse((o) => { if (o.isMesh) { o.material = this.glowMat; o.renderOrder = 2; o.castShadow = false; } });
      scene.add(this.glowModel);
      this._apply();
      this.flatTours = APARTMENT_TOURS.map(apartment => createFlatTour({
        scene, camera: cam, renderer: r, controls: this.controls, ...apartment,
        storageKey: 'rajpara-pointers-v2-' + apartment.id,
        building: model, floor: FLOORS.find(f => f.id === apartment.floorId), speed: this.reduce ? 100 : 1,
        panoramaOnly: this.o.dollhouseEntry !== true,
        panoramaDive: false,   // the gold dust needs the room to open at its resting view
      }));
      this.flatTour = this.flatTours[0];
      this.flatTours.forEach((tour, index) => tour.onChange(state => {
        if (state.status !== 'idle' && this.mode !== 'flat') {
          this._flatPreviousMode = this.mode;
          this._activeFlat = tour;
          // gold dust: the render crumbles into the chosen floor (was the "window dive")
          if (this.o.dollhouseEntry !== true) this._tourDustIn(FLOORS.find(f => f.id === APARTMENT_TOURS[index].floorId));

          this._flatInterruptedLift = Boolean(this._lift);
          this.mode = 'flat'; this._lift = null; this._introT0 = null;
          this.photo?.remove(); this.photo = null;
          this._flatControls = { autoRotate: this.controls.autoRotate, minPolarAngle: this.controls.minPolarAngle, maxPolarAngle: this.controls.maxPolarAngle };
          this.controls.autoRotate = false; this.controls.minPolarAngle = 0; this.controls.maxPolarAngle = Math.PI;
          this._show(null); this._fade = null; this.glowMat.opacity = 0; this.frame.visible = false; this.glowModel.visible = false; this.labels.style.display = 'none';
          this.o.onApartmentChange?.(true);
        } else if (tour === this._activeFlat && state.status === 'pano' && this._tourDust) {
          this._tourDustReveal();
        } else if (tour === this._activeFlat && state.status === 'closing') {
          this._tourDustOut();
        } else if (tour === this._activeFlat && state.status === 'idle' && this.mode === 'flat') {
          this._activeFlat = null;
          this.mode = this._flatPreviousMode === 'pano' ? 'pano' : 'overview';
          Object.assign(this.controls, this._flatControls); this.labels.style.display = '';
          this._tourDustSettle();
          if (this._flatInterruptedLift && this.mode === 'overview') this.controls.enabled = true;
          this.o.onApartmentChange?.(false);
        }
      }));
      this.ready = true; this._intro(); this.o.onReady?.();
    };
    if (this.o.modelData) loader.parse(this.o.modelData, '', onModel);
    else loader.load(this.o.modelUrl, onModel, (e) => e.total && this.o.onProgress?.(e.loaded / e.total), error => { if (!this.disposed) this.o.onError?.(error); });

    /* ---------- orbit ---------- */
    const c = this.controls = new OrbitControls(cam, r.domElement);
    c.target.set(-2, 62, 2); c.enableDamping = true; c.dampingFactor = 0.07;
    c.enablePan = false; c.enableZoom = true;
    c.minDistance = 55; c.maxDistance = 1600;
    c.touches.TWO = THREE.TOUCH.DOLLY_ROTATE;
    c.minPolarAngle = 0.5; c.maxPolarAngle = 1.48;
    c.autoRotate = !this.reduce; c.autoRotateSpeed = 0.3;
    cam.position.set(260, 95, 360);

    /* ---------- panorama scene ---------- */
    this.panoScene = new THREE.Scene();
    this.panoCam = new THREE.PerspectiveCamera(75, 1, 0.1, 1000);
    this.panoMat = new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.BackSide, toneMapped: false, fog: false });
    const sphere = new THREE.Mesh(new THREE.SphereGeometry(500, 64, 40), this.panoMat);
    sphere.scale.x = -1;   // mirror so the panorama isn't reversed; three.js keeps BackSide correct for negative scale
    this.panoScene.add(sphere);
    this.look = { yaw: 0, pitch: 0, tYaw: 0, tPitch: 0, fov: 75, tFov: 75 };

    this._events();
    this._resize = () => {
      const w = el.clientWidth || 1, h = el.clientHeight || 1;
      r.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix();
      this.panoCam.aspect = w / h; this.panoCam.updateProjectionMatrix();
    };
    this._ro = new ResizeObserver(this._resize); this._ro.observe(el); this._resize();
    this._makeLabels();
    this._setupProjection();
    this._apply();
  }

  /* projector = the camera that made the render; also used for the 'photo comes alive' start */
  _matchedProjection(w, h) {
    const m = this.o.projection.camera, a = m.imageAspect;
    const imgH = Math.max(h, w / a), imgW = imgH * a, left = (w - imgW) / 2, top = (h - imgH) / 2;
    const f = m.focal * imgH, ppx = left + m.principal[0] * imgW, ppy = top + m.principal[1] * imgH, n = 1;
    return new THREE.Matrix4().makePerspective(-ppx / f * n, (w - ppx) / f * n, ppy / f * n, -(h - ppy) / f * n, n, 6000);
  }
  _setupProjection() {
    const P = this.o.projection; if (!P) return;
    const c = P.camera, a = c.imageAspect, f = c.focal, px = c.principal[0], py = c.principal[1];
    const proj = new THREE.Matrix4().makePerspective(-(px * a) / f, ((1 - px) * a) / f, py / f, -(1 - py) / f, 1, 6000);
    const pcam = new THREE.PerspectiveCamera(); // a camera looks down -Z
    pcam.position.fromArray(c.position); pcam.lookAt(c.position[0], c.position[1], c.position[2] - 1); pcam.updateMatrixWorld();
    this.uni.uProjMat.value.multiplyMatrices(proj, pcam.matrixWorld.clone().invert());
    this.uni.uProjPos.value.fromArray(c.position);
    new THREE.TextureLoader().load(P.image, (t) => { if (this.disposed) { t.dispose(); return; } t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = this.renderer.capabilities.getMaxAnisotropy(); t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; this.uni.uProjTex.value = t; this._apply(); });
    if (P.startFromPhoto !== false && !this.reduce) {
      this.photo = document.createElement('img'); this.photo.src = P.image; this.photo.alt = '';
      this.photo.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;object-fit:cover;pointer-events:none;transition:opacity 1.2s ease';
      this.el.insertBefore(this.photo, this.vignette);
    }
  }

  /* sky dome with gradient + sun glow */
  _sky() {
    this.skyMat = new THREE.ShaderMaterial({
      uniforms: { top: { value: new THREE.Color() }, horizon: { value: new THREE.Color() }, bottom: { value: new THREE.Color() },
        sunDir: { value: new THREE.Vector3(0, 1, 0) }, sunCol: { value: new THREE.Color() }, sunGlow: { value: 1 } },
      vertexShader: 'varying vec3 vDir; void main(){ vDir = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
      fragmentShader: `uniform vec3 top, horizon, bottom, sunCol; uniform vec3 sunDir; uniform float sunGlow; varying vec3 vDir;
        void main(){ float h = normalize(vDir).y;
          vec3 c = h > 0.0 ? mix(horizon, top, pow(clamp(h * 1.6, 0.0, 1.0), 0.42)) : mix(horizon, bottom, pow(clamp(-h,0.0,1.0), 0.35));
          // Hold the lower sky at the same colour as fully fogged ground.
          c = mix(horizon, c, smoothstep(0.0, 0.18, h));
          float s = max(dot(normalize(vDir), normalize(sunDir)), 0.0);
          c += sunCol * (pow(s, 900.0) * 1.2 + pow(s, 24.0) * 0.35 + pow(s, 4.0) * 0.12) * sunGlow * smoothstep(0.0, 0.08, h);
          gl_FragColor = vec4(c, 1.0);
          #include <colorspace_fragment>
        }`,
      side: THREE.BackSide, depthWrite: false, fog: false,
    });
    this.sky = new THREE.Mesh(new THREE.SphereGeometry(3000, 48, 24), this.skyMat);
    this.sky.renderOrder = -10; this.scene.add(this.sky);
  }

  /* open park sector in front of the tower (where the render was taken from) */
  _park(x, z, pad) { return z > -pad && z < 760 && Math.abs(x) < 150 + z * 0.55 + pad; }

  _rnd() { this._seed = (this._seed * 16807) % 2147483647; return this._seed / 2147483647; }

  _clouds() {
    const cv = document.createElement('canvas'); cv.width = 256; cv.height = 128; const g = cv.getContext('2d');
    for (let i = 0; i < 14; i++) {
      const x = 40 + this._rnd() * 176, y = 50 + this._rnd() * 40, rr = 22 + this._rnd() * 34;
      const gr = g.createRadialGradient(x, y, 0, x, y, rr);
      gr.addColorStop(0, 'rgba(255,255,255,.9)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = gr; g.beginPath(); g.arc(x, y, rr, 0, Math.PI * 2); g.fill();
    }
    const tex = new THREE.CanvasTexture(cv);
    this.cloudMat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, fog: false });
    this.clouds = new THREE.Group();
    for (let i = 0; i < 26; i++) {
      const s = new THREE.Sprite(this.cloudMat);
      const a = this._rnd() * Math.PI * 2, d = 1300 + this._rnd() * 1300;
      s.position.set(Math.cos(a) * d, 520 + this._rnd() * 420, Math.sin(a) * d);
      const w = 300 + this._rnd() * 420; s.scale.set(w, w * 0.32, 1);
      this.clouds.add(s);
    }
    this.scene.add(this.clouds);
  }

  _stars() {
    const n = 1400, p = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      const a = this._rnd() * Math.PI * 2, y = 0.08 + this._rnd() * 0.92, rr = Math.sqrt(1 - y * y);
      p.set([Math.cos(a) * rr * 2600, y * 2600, Math.sin(a) * rr * 2600], i * 3);
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3));
    this.starMat = new THREE.PointsMaterial({ color: '#FFFFFF', size: 1.6, sizeAttenuation: false, transparent: true, opacity: 0, depthWrite: false, fog: false });
    this.stars = new THREE.Points(g, this.starMat); this.scene.add(this.stars);
  }

  _ground() {
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(9000, 9000), new THREE.MeshStandardMaterial({ color: '#8E9682', roughness: 1 }));
    ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; this.scene.add(ground);
    // roads on a 70 m grid, plus glowing street lines at night
    const roads = [], lines = [];
    for (let i = -16; i <= 16; i++) {
      const o = i * 70 + 35;
      roads.push(new THREE.PlaneGeometry(2300, 13).rotateX(-Math.PI / 2).translate(0, 0.05, o));
      roads.push(new THREE.PlaneGeometry(13, 2300).rotateX(-Math.PI / 2).translate(o, 0.05, 0));
      lines.push(new THREE.PlaneGeometry(2300, 0.5).rotateX(-Math.PI / 2).translate(0, 0.08, o + 5.6));
      lines.push(new THREE.PlaneGeometry(2300, 0.5).rotateX(-Math.PI / 2).translate(0, 0.08, o - 5.6));
      lines.push(new THREE.PlaneGeometry(0.5, 2300).rotateX(-Math.PI / 2).translate(o + 5.6, 0.08, 0));
      lines.push(new THREE.PlaneGeometry(0.5, 2300).rotateX(-Math.PI / 2).translate(o - 5.6, 0.08, 0));
    }
    const merge = (arr) => { const g = new THREE.BufferGeometry(); const pos = []; arr.forEach((a) => { const n = a.toNonIndexed(); pos.push(...n.attributes.position.array); }); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals(); return g; };
    const roadMesh = new THREE.Mesh(merge(roads), new THREE.MeshStandardMaterial({ color: '#4A4C50', roughness: 0.95 }));
    roadMesh.receiveShadow = true; this.scene.add(roadMesh);
    this.streetMat = new THREE.MeshBasicMaterial({ color: '#FFC56E', transparent: true, opacity: 0 });
    this.scene.add(new THREE.Mesh(merge(lines), this.streetMat));
    // plaza around the tower
    const plaza = new THREE.Mesh(new THREE.BoxGeometry(108, 0.4, 92), new THREE.MeshStandardMaterial({ color: '#C9C2B4', roughness: 0.9 }));
    plaza.position.set(-2, 0.2, 2); plaza.receiveShadow = true; this.scene.add(plaza);
  }

  /* low-poly city with procedural windows (lit at night) */
  _city() {
    const boxes = [];
    for (let gx = -15; gx <= 15; gx++) for (let gz = -15; gz <= 15; gz++) {
      const cx = gx * 70, cz = gz * 70; const d = Math.hypot(cx, cz);
      if (d < 80) continue;
      if (this._park(cx, cz, 30)) continue;
      const n = d < 260 ? 2 + Math.floor(this._rnd() * 2) : 1 + Math.floor(this._rnd() * 2);
      for (let k = 0; k < n; k++) {
        const w = 16 + this._rnd() * 18, dd = 16 + this._rnd() * 18;
        const tall = this._rnd() < 0.1 ? 55 + this._rnd() * 45 : 10 + this._rnd() * (d < 300 ? 42 : 30);
        const px = cx + (this._rnd() - 0.5) * (52 - w), pz = cz + (this._rnd() - 0.5) * (52 - dd);
        if (this._park(px, pz, Math.max(w, dd) / 2)) continue;
        boxes.push([px, pz, w, tall, dd]);
      }
    }
    const geo = new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0);
    const mat = new THREE.MeshStandardMaterial({ color: '#B3AEA6', roughness: 0.95, flatShading: true });
    mat.onBeforeCompile = (sh) => {
      sh.uniforms.uCity = this.uni.uCity;
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWPos;')
        .replace('#include <project_vertex>', '#include <project_vertex>\nvec4 wp4 = vec4(transformed,1.0);\n#ifdef USE_INSTANCING\nwp4 = instanceMatrix * wp4;\n#endif\nvWPos = (modelMatrix * wp4).xyz;');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vWPos;\nuniform float uCity;')
        .replace('#include <color_fragment>', `#include <color_fragment>
          vec3 wn = normalize(cross(dFdx(vWPos), dFdy(vWPos)));
          float side = step(abs(wn.y), 0.5);
          float win = step(fract(vWPos.y / 3.2), 0.55) * step(fract((vWPos.x + vWPos.z) / 3.4), 0.68) * side * step(2.0, vWPos.y);
          diffuseColor.rgb *= mix(0.72, 1.0, smoothstep(0.0, 45.0, vWPos.y));
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.20, 0.26, 0.33), win * 0.75);`)
        .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
          vec3 cell = floor(vec3(vWPos.x / 3.4, vWPos.y / 3.2, vWPos.z / 3.4));
          float hh = fract(sin(dot(cell, vec3(12.9898, 78.233, 37.719))) * 43758.5453);
          totalEmissiveRadiance += vec3(1.0, 0.68, 0.36) * win * step(1.0 - uCity, hh) * 0.9;`);
    };
    const inst = new THREE.InstancedMesh(geo, mat, boxes.length);
    const m4 = new THREE.Matrix4();
    boxes.forEach(([x, z, w, h, d], i) => { m4.compose(new THREE.Vector3(x, 0, z), new THREE.Quaternion(), new THREE.Vector3(w, h, d)); inst.setMatrixAt(i, m4); });
    inst.castShadow = true; inst.receiveShadow = true;
    this.scene.add(inst); this.cityMat = mat;
  }

  _trees() {
    const crown = new THREE.IcosahedronGeometry(3.4, 0).translate(0, 6.5, 0);
    const trunk = new THREE.CylinderGeometry(0.35, 0.5, 4, 5).translate(0, 2, 0);
    const n = 900, cm = new THREE.InstancedMesh(crown, new THREE.MeshStandardMaterial({ color: '#557A45', flatShading: true, roughness: 1 }), n);
    const tm = new THREE.InstancedMesh(trunk, new THREE.MeshStandardMaterial({ color: '#6B5844', roughness: 1 }), n);
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion();
    let i = 0;
    while (i < n) {
      const lane = Math.floor(this._rnd() * 33) - 16, along = (this._rnd() - 0.5) * 1500, sideOff = (this._rnd() < 0.5 ? -1 : 1) * 9;
      const vertical = this._rnd() < 0.5;
      let x = vertical ? lane * 70 + 35 + sideOff : along, z = vertical ? along : lane * 70 + 35 + sideOff;
      if (this._rnd() < 0.25) { const a = this._rnd() * Math.PI * 2, rr = 58 + this._rnd() * 14; x = Math.cos(a) * rr; z = Math.sin(a) * rr; }
      if (this._park(x, z, 0) && this._rnd() < 0.7) { x = (this._rnd() - 0.5) * 380; z = 60 + this._rnd() * 300; }
      if (Math.abs(x) < 56 && Math.abs(z) < 48) continue;
      if (Math.hypot(x + 4.8, z - 264) < 70) continue;
      const s = 0.8 + this._rnd() * 0.7;
      q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), this._rnd() * 6);
      m4.compose(new THREE.Vector3(x, 0, z), q, new THREE.Vector3(s, s, s));
      cm.setMatrixAt(i, m4); tm.setMatrixAt(i, m4); i++;
    }
    cm.castShadow = true; tm.castShadow = true;
    this.scene.add(cm, tm);
  }

  async _realSurroundings(site, fake) {
        this._mapAbort = new AbortController();
        const timeout = this._later(() => this._mapAbort.abort(), 15000);
		try {
			const d = await loadRealSurroundings(site, {
				signal: this._mapAbort.signal,
                skip: site.keepViewClear === false ? null : (x, z, r) => this._park(x, z, r)
			});
			if (this.disposed) { Object.values(d).forEach(value => value?.dispose?.()); return; }
			const group = new THREE.Group();
			group.name = "real-surroundings";
			const add = (geo, mat, cast, layer = 0) => {
				if (!geo || !mat) { geo?.dispose(); return; }
				if (layer) {
                    // Keep flat map surfaces above the preceding layer in the depth buffer.
                    mat.polygonOffset = true;
                    mat.polygonOffsetFactor = -layer;
                    mat.polygonOffsetUnits = -4 * layer;
                    mat.needsUpdate = true;
                }
                const m = new THREE.Mesh(geo, mat);
                m.renderOrder = layer;
				m.castShadow = cast;
				m.receiveShadow = true;
				group.add(m);
			};
			// fake.ground = [ground plane, roads, street lines, plaza]; fake.city = [city blocks]
			const cityMesh = fake.city.find((o) => o.isMesh);
			if (d.water) add(d.water, new THREE.MeshStandardMaterial({ color: "#7FA2B0", roughness: 0.35 }), false, 1);
			if (d.green) add(d.green, new THREE.MeshStandardMaterial({ color: "#7D9A6C", roughness: 1 }), false, 2);
			add(d.roads, fake.ground[1] && fake.ground[1].material, false, 3);
			add(d.roadLines, this.streetMat, false, 4); // glows at night like the sample streets
			add(d.buildings, cityMesh && cityMesh.material, true); // same lit-window shader as the sample city

			// trees: same models as the sample trees, placed in real parks / green areas
			const n = d.trees.length / 4;
			if (n) {
				const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0);
				fake.trees.filter((o) => o.isInstancedMesh).forEach((src) => {
					const im = new THREE.InstancedMesh(src.geometry, src.material, n);
					for (let i = 0; i < n; i++) {
						const x = d.trees[i * 4], z = d.trees[i * 4 + 1], s = d.trees[i * 4 + 2], r = d.trees[i * 4 + 3];
						q.setFromAxisAngle(up, r);
						m4.compose(new THREE.Vector3(x, 0, z), q, new THREE.Vector3(s, s, s));
						im.setMatrixAt(i, m4);
					}
					im.castShadow = src.castShadow;
					im.receiveShadow = src.receiveShadow;
					group.add(im);
				});
			}

			// Remove replaced sample objects, retaining shared materials and tree geometry.
			const replaced = [fake.ground[1], fake.ground[2], ...fake.city, ...fake.trees].filter(Boolean);
            const geometries = new Set(), materials = new Set();
            group.traverse(object => {
                if (object.geometry) geometries.add(object.geometry);
                if (object.material) [].concat(object.material).forEach(material => materials.add(material));
            });
            for (const object of replaced) {
                this.scene.remove(object);
                if (object.isInstancedMesh) object.dispose();
                if (object.geometry && !geometries.has(object.geometry)) object.geometry.dispose();
                if (object.material) [].concat(object.material).forEach(material => {
                    if (!materials.has(material)) material.dispose();
                });
            }
			this.scene.add(group);
            // Development preview only; save the logged bearing in SITE and reload.
            if (import.meta.env.DEV) {
                const onKey = event => {
                    if (this.disposed || this.mode !== 'overview') return;
                    if (event.ctrlKey || event.metaKey || event.altKey || event.isComposing) return;
                    if (event.target instanceof Element && event.target.closest('input, textarea, select, [contenteditable]:not([contenteditable="false"])')) return;
                    if (event.code !== 'BracketLeft' && event.code !== 'BracketRight') return;
                    event.preventDefault();
                    const step = (event.shiftKey ? 1 : 5) * (event.code === 'BracketRight' ? 1 : -1);
                    group.rotation.y += THREE.MathUtils.degToRad(step);
                    const bearing = ((site.frontBearing + THREE.MathUtils.radToDeg(group.rotation.y)) % 360 + 360) % 360;
                    console.log('[tour] frontBearing:', Number(bearing.toFixed(2)));
                };
                this._removeBearingShortcut?.();
                window.addEventListener('keydown', onKey);
                this._removeBearingShortcut = () => window.removeEventListener('keydown', onKey);
            }
			if (this.o.showMapCredit === true) this._mapCredit();
		} catch (e) {
			if (!this.disposed) console.warn("[tour] real surroundings unavailable, keeping the sample city:", e);
		} finally { clearTimeout(timeout); this.timers.delete(timeout); }
	}

	/* required credit for the free map data */
	_mapCredit() {
		if (this.credit) return;
		const c = document.createElement("div");
		c.innerHTML =
      '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a> &middot; ' +
      '<a href="https://openfreemap.org" target="_blank" rel="noopener">OpenFreeMap</a> &middot; ' +
      '<a href="https://www.openmaptiles.org/" target="_blank" rel="noopener">OpenMapTiles</a>';
		c.style.cssText =
			"position:absolute;right:10px;bottom:100px;z-index:5;font:10px/1.4 system-ui,sans-serif;" +
			"color:rgba(255,255,255,.85);text-shadow:0 1px 2px rgba(0,0,0,.6);pointer-events:auto";
		c.querySelectorAll("a").forEach((a) => (a.style.color = "inherit"));
		this.el.appendChild(c);
		this.credit = c;
	}

  /* tower material patch: lit windows (glass) + the reference photo projected from its matched camera */
  _projected(mat, windows) {
    mat.onBeforeCompile = (sh) => {
      Object.assign(sh.uniforms, { uLit: this.uni.uLit, uGlow: this.uni.uGlow, uProjTex: this.uni.uProjTex, uProjMat: this.uni.uProjMat,
        uProjPos: this.uni.uProjPos, uProjMix: this.uni.uProjMix, uProjGain: this.uni.uProjGain });
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWPos;')
        .replace('#include <project_vertex>', '#include <project_vertex>\nvWPos = (modelMatrix * vec4(transformed, 1.0)).xyz;');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
        varying vec3 vWPos; uniform float uLit, uGlow, uProjMix, uProjGain; uniform sampler2D uProjTex; uniform mat4 uProjMat; uniform vec3 uProjPos;`)
        .replace('#include <emissivemap_fragment>', windows ? `#include <emissivemap_fragment>
          vec2 cell = floor(vec2((vWPos.x + vWPos.z) / 2.4, (vWPos.y - 33.7) / 3.05));
          float h = fract(sin(dot(cell, vec2(12.9898, 78.233))) * 43758.5453);
          float lit = step(1.0 - uLit, h) * step(33.7, vWPos.y) * step(vWPos.y, 125.0);
          vec3 warm = mix(vec3(1.0, 0.52, 0.20), vec3(1.0, 0.72, 0.42), fract(h * 7.0)) * mix(0.55, 1.0, fract(h * 13.0));
          totalEmissiveRadiance += warm * lit * uGlow * (1.0 - uProjMix);` : '#include <emissivemap_fragment>')
        .replace('#include <colorspace_fragment>', `
          if (uProjMix > 0.001) {
            vec4 pc = uProjMat * vec4(vWPos, 1.0);
            vec2 puv = pc.xy / pc.w * 0.5 + 0.5;
            vec3 fn = normalize(cross(dFdx(vWPos), dFdy(vWPos)));
            float facing = dot(fn, normalize(uProjPos - vWPos));
            float inside = step(0.0, pc.w) * step(0.0, puv.x) * step(puv.x, 1.0) * step(0.0, puv.y) * step(puv.y, 1.0);
            float w = smoothstep(0.35, 0.75, facing) * inside * uProjMix;
            gl_FragColor.rgb = mix(gl_FragColor.rgb, texture2D(uProjTex, puv).rgb * uProjGain, w);
          }
          #include <colorspace_fragment>`);
    };
    mat.customProgramCacheKey = () => 'rajpara-proj-' + (windows ? 'w' : 'n');
    mat.needsUpdate = true;
  }

  /* ------------------------------------------------------------------ time of day */
  setTime(t) {
    if (!PRESETS[t]) return;
    this.time = t;
    this._tween = { from: JSON.parse(JSON.stringify(this.state)), to: PRESETS[t], t0: performance.now(), dur: this.reduce ? 1 : 1600 };
    if (this.mode === 'pano' && this.panoFloor) this._loadPano(this.panoFloor, true);
  }
  _stepTween(now) {
    const tw = this._tween; if (!tw) return;
    const k = Math.min(1, (now - tw.t0) / tw.dur), e = ease(k);
    for (const key in tw.to) {
      const a = tw.from[key], b = tw.to[key];
      if (typeof b === 'string') this.state[key] = '#' + new THREE.Color(a).lerp(new THREE.Color(b), e).getHexString();
      else if (Array.isArray(b)) this.state[key] = b.map((v, i) => a[i] + (v - a[i]) * e);
      else this.state[key] = a + (b - a) * e;
    }
    this._apply();
    if (k >= 1) this._tween = null;
  }
  _apply() {
    const s = this.state;
    this.skyMat.uniforms.top.value.set(s.top); this.skyMat.uniforms.horizon.value.set(s.horizon); this.skyMat.uniforms.bottom.value.set(s.bottom);
    this.skyMat.uniforms.sunCol.value.set(s.sun); this.skyMat.uniforms.sunGlow.value = s.sunGlow;
    const dir = new THREE.Vector3().fromArray(s.sunDir).normalize();
    this.skyMat.uniforms.sunDir.value.copy(dir);
    this.sun.color.set(s.sun); this.sun.intensity = s.sunI; this.sun.position.copy(dir).multiplyScalar(600).add(this.sun.target.position);
    this.hemi.color.set(s.hemiSky); this.hemi.groundColor.set(s.hemiGnd); this.hemi.intensity = s.hemiI;
    this.scene.fog.color.set(s.fog);
    if (this.cityMat) this.cityMat.color.set(s.cityColor);
    this.cloudMat.color.set(s.cloud); this.cloudMat.opacity = s.cloudO;
    this.starMat.opacity = s.stars;
    this.renderer.toneMappingExposure = s.exp;
    (this.mats || []).forEach((m) => (m.envMapIntensity = s.env));
    this.uni.uLit.value = s.lit; this.uni.uGlow.value = s.glow; this.uni.uCity.value = s.city;
    this.streetMat.opacity = s.street * 0.85;
    if (this.shopMat) this.shopMat.emissiveIntensity = s.shop;
    if (this.goldMat) this.goldMat.emissiveIntensity = s.gold;
    // Panoramas already contain their intended lighting; preserve the source colours.
    this.panoMat.color.set(0xffffff);
    this.uni.uProjMix.value = this.uni.uProjTex.value ? s.proj : 0; this.uni.uProjGain.value = s.projGain;
  }

  /* ------------------------------------------------------------------ labels */
  _makeLabels() {
    this.labelEls = this.o.labelFloors.map((id) => {
      const fl = FLOORS.find((f) => f.id === id); const d = document.createElement('div');
      d.textContent = id;
      d.style.cssText = 'position:absolute;left:0;top:0;display:flex;align-items:center;gap:8px;font:500 12px/1 Jost,system-ui,sans-serif;color:#000;letter-spacing:.08em;text-shadow:0 1px 6px rgba(0,0,0,.6);white-space:nowrap;will-change:transform';
      d.innerHTML = '<span style="width:18px;height:1px;background:rgba(255,255,255,.85)"></span>' + id;
      this.labels.appendChild(d); return { fl, d };
    });
  }
  _placeLabels() {
    const w = this.el.clientWidth, h = this.el.clientHeight, v = new THREE.Vector3();
    // put labels on the side of the tower facing right on screen
    const right = new THREE.Vector3().setFromMatrixColumn(this.camera.matrixWorld, 0);
    for (const { fl, d } of this.labelEls) {
      v.set(-2 + right.x * 34, (fl.bottom + fl.top) / 2, 2 + right.z * 34).project(this.camera);
      d.style.transform = `translate(${((v.x + 1) / 2 * w).toFixed(1)}px, ${((1 - v.y) / 2 * h - 6).toFixed(1)}px)`;
      d.style.opacity = (this.hovered || this.external) && (this.hovered || this.external).id === fl.id ? 1 : 0.75;
    }
  }

  /* ------------------------------------------------------------------ hover */
  _floorAt(e) {
    const rc = this.renderer.domElement.getBoundingClientRect();
    const ndc = new THREE.Vector2(((e.clientX - rc.left) / rc.width) * 2 - 1, -((e.clientY - rc.top) / rc.height) * 2 + 1);
    const ray = new THREE.Raycaster(); ray.setFromCamera(ndc, this.camera);
    const hit = ray.intersectObjects(this.pick.children, false)[0];
    return hit ? hit.object.userData.floor : null;
  }
  _show(fl, strength = 0.6) {
    if (fl === this.current && this._glowTo === (fl ? strength : 0)) return;
    this.current = fl; this._glowTo = fl ? strength : 0;
    if (fl) {
      this.lower.constant = -fl.bottom; this.upper.constant = fl.top;
      this.frame.visible = true;
      this.frame.scale.set(fl.x[1] - fl.x[0] + 0.6, fl.top - fl.bottom, fl.z[1] - fl.z[0] + 0.6);
      this.frame.position.set((fl.x[0] + fl.x[1]) / 2, (fl.bottom + fl.top) / 2, (fl.z[0] + fl.z[1]) / 2);
      if (this.glowModel) this.glowModel.visible = true;
    }
    this._fade = { t0: performance.now(), from: this.glowMat.opacity, to: this._glowTo };
  }
  _stepFade(now) {
    const f = this._fade; if (!f) return;
    const k = Math.min(1, (now - f.t0) / 220);
    this.glowMat.opacity = f.from + (f.to - f.from) * (1 - (1 - k) * (1 - k));
    this.frameMat.opacity = Math.min(1, this.glowMat.opacity * 2.2);
    if (k >= 1) { this._fade = null; if (!this._glowTo) { this.frame.visible = false; if (this.glowModel) this.glowModel.visible = false; } }
  }
  highlight(id) {
    this.external = id == null ? null : FLOORS.find((f) => f.id === String(id)) || null;
    if (this.mode === 'overview' && !this.hovered) this._show(this.external);
  }

  /* ------------------------------------------------------------------ input */
  _events() {
    const el = this.renderer.domElement;
    this._onMove = (e) => {
      if (this.mode === 'pano') {
        if (this._drag) {
          const dx = e.clientX - this._drag.x, dy = e.clientY - this._drag.y; this._drag = { x: e.clientX, y: e.clientY };
          const k = this.look.fov / 75 * 0.0035;
          this.look.tYaw += dx * k * 1.2; this.look.tPitch = clamp(this.look.tPitch + dy * k, -1.35, 1.35);
        }
        return;
      }
      if (this.mode !== 'overview') return;
      const fl = this._floorAt(e);
      if (fl !== this.hovered) {
        this.hovered = fl; el.style.cursor = fl ? 'pointer' : '';
        this.o.onHoverFloor?.(fl); this._show(fl || this.external);
      }
    };
    this._onLeave = () => { if (this.mode !== 'overview' || !this.hovered) return; this.hovered = null; el.style.cursor = ''; this.o.onHoverFloor?.(null); this._show(this.external); };
    // Hand the camera back before OrbitControls receives the first drag or zoom.
    this._onOrbitInput = () => {
      if (this.mode !== 'overview') return;
      if (!this.photo && !this._lift && !this._introT0) return;
      this.photo?.remove(); this.photo = null; this._returnedPhoto = null;
      this._lift = null; this._introT0 = null;
      this.controls.enabled = true; this.controls.autoRotate = false;
      this.camera.updateProjectionMatrix(); this.controls.update();
    };
    this._onDown = (e) => {
      if (!e.isPrimary) { this._downAt = null; return; }
      this.controls.autoRotate = false;
      this._downAt = { x: e.clientX, y: e.clientY };
      if (this.mode === 'pano') { this._drag = { x: e.clientX, y: e.clientY }; el.setPointerCapture?.(e.pointerId); }
    };
    this._onUp = (e) => {
      this._drag = null;
      const moved = this._downAt ? Math.hypot(e.clientX - this._downAt.x, e.clientY - this._downAt.y) : 99; this._downAt = null;
      if (moved < 5 && this.mode === 'overview') { const fl = this._floorAt(e); if (fl) this.goToFloor(fl.id); }
    };
    this._onWheel = (e) => {
      if (this.mode === 'overview') return;
      e.preventDefault();
      const unit = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? this.el.clientHeight : 1;
      const dy = clamp(e.deltaY * unit, -120, 120);
      if (this.mode === 'pano') {
        if (this._panoBusy || this._entering) return;
        const atZoomLimit = this.look.tFov >= 90;
        this.look.tFov = clamp(this.look.tFov + dy * 0.05, 30, 90);
        this._outAcc = dy > 0 && atZoomLimit ? (this._outAcc || 0) + dy : 0;
        if (this._outAcc > 260) this.exitPanorama();
        return;
      }
      if (!this.ready || this._entering) return;
      if (this.mode === 'flying') this.targetProgress = clamp(this.targetProgress - dy * 0.0011, 0, 1);
    };
    el.addEventListener('pointermove', this._onMove);
    el.addEventListener('pointerleave', this._onLeave);
    el.addEventListener('pointerdown', this._onOrbitInput, true);
    el.addEventListener('wheel', this._onOrbitInput, { capture: true, passive: true });
    el.addEventListener('pointerdown', this._onDown);
    window.addEventListener('pointerup', this._onUp);
    this._onCancel = () => { this._drag = null; this._downAt = null; };
    el.addEventListener('pointercancel', this._onCancel);
    el.addEventListener('lostpointercapture', this._onCancel);
    el.addEventListener('wheel', this._onWheel, { passive: false });
  }

  /* ------------------------------------------------------------------ flight */
  _beginFlight(fl) {
    this._lift = null; this._introT0 = null; this.photo?.remove(); this.photo = null;
    if (!fl) return;
    this.flightFloor = fl; this.mode = 'flying'; this.controls.enabled = false; this.controls.autoRotate = false;
    this.o.onFlightStart?.(fl);
    const cam = this.camera;
    const C = new THREE.Vector3((fl.x[0] + fl.x[1]) / 2, (fl.bottom + fl.top) / 2 + 0.2, (fl.z[0] + fl.z[1]) / 2);
    const d = new THREE.Vector3(cam.position.x - C.x, 0, cam.position.z - C.z).normalize();
    const ext = Math.abs(d.x) * (fl.x[1] - fl.x[0]) / 2 + Math.abs(d.z) * (fl.z[1] - fl.z[0]) / 2;
    this.path = {
      p0: cam.position.clone(),
      p1: C.clone().add(d.clone().multiplyScalar(ext + 140)).add(new THREE.Vector3(0, 18, 0)),
      p2: C.clone().add(d.clone().multiplyScalar(ext + 26)),
      p3: C.clone().add(d.clone().multiplyScalar(ext + 1.2)),
      t0: this.controls.target.clone(), C, fov0: cam.fov,
    };
    this.progress = 0; this.targetProgress = 0;
    this._show(fl, 0.5);
  }
  _stepFlight() {
    if (this.mode !== 'flying') return;
    if (this.reduce && this._auto) { this.progress = 1; this.targetProgress = 1; }
    this.progress += (this.targetProgress - this.progress) * (this._auto ? 0.06 : 0.11);
    if (this._auto) this.targetProgress = Math.min(1, this.targetProgress + 0.012);
    const t = clamp(this.progress, 0, 1), P = this.path, u = 1 - t;
    const pos = P.p0.clone().multiplyScalar(u * u * u).addScaledVector(P.p1, 3 * u * u * t).addScaledVector(P.p2, 3 * u * t * t).addScaledVector(P.p3, t * t * t);
    this.camera.position.copy(pos);
    const look = P.t0.clone().lerp(P.C, Math.min(1, Math.pow(t, 0.6)));
    this.camera.lookAt(look);
    this.camera.fov = P.fov0 + (62 - P.fov0) * Math.pow(t, 3);   // rush as you reach the window
    this.camera.updateProjectionMatrix();
    this.vignette.style.opacity = clamp((t - 0.55) / 0.45, 0, 1).toFixed(3);
    this.labels.style.opacity = (1 - clamp(t * 4, 0, 1)).toFixed(3);
    if (this.flightFloor) { const g = 0.5 * (1 - clamp((t - 0.6) / 0.3, 0, 1)); this._fade = null; this.glowMat.opacity = g; this.frameMat.opacity = Math.min(1, g * 2); }
    if (t > 0.985 && this.targetProgress >= 1 && !this._entering) this._enterPano(this.flightFloor);
    if (!this._entering && this.targetProgress <= 0 && t < 0.004) this._endFlight();
  }
  _endFlight() {
    this.mode = 'overview'; this.controls.enabled = true; this._auto = false;
    this.controls.target.copy(this.path.t0); this.camera.fov = this.path.fov0; this.camera.updateProjectionMatrix();
    this.vignette.style.opacity = 0; this.labels.style.opacity = 1;
    this.flightFloor = null; this._show(this.hovered || this.external);
    this.o.onFlightEnd?.();
  }
  goToFloor(id) {
    if (this.mode === 'flat' || this._entering) return;
    const fl = FLOORS.find((f) => f.id === String(id)); if (!fl || !this.ready) return;
    if (this.mode === 'pano') { this.panoFloor = fl; this._loadPano(fl); this.o.onEnterFloor?.(fl); return; }
    if (this.mode !== 'flying' || this.flightFloor?.id !== fl.id) this._beginFlight(fl);
    this._auto = true;
  }

  /* ------------------------------------------------------------------ panorama */
  _panoUrl(fl) {
    const p = this.o.panoramas[fl.id];
    if (!p) return null;
    return typeof p === 'string' ? p : (p[this.time] || p.day || p.evening || p.night);
  }
  _placeholderPano(fl) {
    // a simple painted room with a wide window showing the real site view (until your panorama is added)
    const cv = document.createElement('canvas'); cv.width = 4096; cv.height = 2048; const g = cv.getContext('2d');
    g.fillStyle = '#EDE6DA'; g.fillRect(0, 0, 4096, 2048);
    g.fillStyle = '#F7F3EC'; g.fillRect(0, 0, 4096, 520);                  // ceiling
    const fg = g.createLinearGradient(0, 1340, 0, 2048); fg.addColorStop(0, '#B58A60'); fg.addColorStop(1, '#8C6744');
    g.fillStyle = fg; g.fillRect(0, 1340, 4096, 708);                       // wooden floor
    g.strokeStyle = 'rgba(70,45,25,.18)'; g.lineWidth = 3;
    for (let x = 0; x < 4096; x += 96) { g.beginPath(); g.moveTo(x, 1340); g.lineTo(x, 2048); g.stroke(); }
    const draw = (img) => {
      // full-height window wall from 1/8 to 3/8 of the panorama = 90° wide, centred in front
      const x0 = 1536 - 512 - 380, w = 1792, y0 = 560, h = 760;
      if (img) g.drawImage(img, 0, img.height * 0.12, img.width, img.height * 0.82, x0, y0, w, h);
      else { const sg = g.createLinearGradient(0, y0, 0, y0 + h); sg.addColorStop(0, '#7FB2E3'); sg.addColorStop(1, '#E8EEF0'); g.fillStyle = sg; g.fillRect(x0, y0, w, h); }
      g.strokeStyle = '#2B2622'; g.lineWidth = 18; g.strokeRect(x0, y0, w, h);
      for (let i = 1; i < 4; i++) { g.beginPath(); g.moveTo(x0 + w * i / 4, y0); g.lineTo(x0 + w * i / 4, y0 + h); g.stroke(); }
      g.fillStyle = '#E2D8C8'; g.fillRect(x0 - 30, y0 + h, w + 60, 26);
      g.fillStyle = 'rgba(42,32,25,.55)'; g.font = '500 44px Jost, sans-serif'; g.textAlign = 'center';
      g.fillText(fl.label + ' · panorama placeholder', 3584, 1000);
    };
    const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace;
    if (this.o.viewFallback) { const im = new Image(); im.onload = () => { draw(im); tex.needsUpdate = true; }; im.src = this.o.viewFallback; }
    draw(null);
    return tex;
  }
  _loadPano(fl, keepView) {
    const url = this._panoUrl(fl);
    const request = this._panoRequest = (this._panoRequest || 0) + 1;
    const set = (tex) => { if (this.disposed || request !== this._panoRequest) { tex.dispose(); return; } tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = this.renderer.capabilities.getMaxAnisotropy(); if (this.panoMat.map && this.panoMat.map !== tex) this.panoMat.map.dispose(); this.panoMat.map = tex; this.panoMat.needsUpdate = true; };
    if (url) new THREE.TextureLoader().load(url, set, undefined, error => { if (!this.disposed && request === this._panoRequest) this.o.onError?.(error); }); else set(this._placeholderPano(fl));
    // start facing the window: your own panoramas can set { url, yaw } per floor; the placeholder faces its window
    const p = this.o.panoramas[fl.id], yaw = (p && typeof p === 'object' && p.yaw != null) ? p.yaw : (url ? 0 : 1.95);
    if (!keepView) Object.assign(this.look, { yaw, pitch: 0, tYaw: yaw, tPitch: 0, fov: 75, tFov: 75 });
  }
  /* ---------- gold dust for the apartment Tour button (render -> room, room -> render) ---------- */
  _tourFrame() {                                    // freeze exactly what the 3D canvas shows now
    this.renderer.render(this.scene, this.camera);
    const src = this.renderer.domElement, c = document.createElement('canvas');
    c.width = src.width; c.height = src.height; c.getContext('2d').drawImage(src, 0, 0);
    return c;
  }
  _tourDustIn(floor) {
    if (this._tourDust) { this._tourDust.fx.dispose(); this._tourDust = null; }
    if (!floor) return;
    const shot = this._divePhoto(floor);             // where this floor sits on the render
    const live = this.photo && parseFloat(getComputedStyle(this.photo).opacity) > 0.5 ? this.photo : null;
    const from = live || this._tourFrame();
    this._tourBack = { image: from, point: shot.point, isPhoto: !!live };
    const fx = this._makeDust(); if (!fx) return;
    try { fx.setSource(from); } catch { fx.dispose(); return; }
    this._tourDust = { fx, gathered: fx.gather(shot.point, 1700 * this._dustTiming()) };
  }
  _tourDustReveal() {
    const d = this._tourDust; if (!d || d.revealing) return; d.revealing = true;
    requestAnimationFrame(async () => {                // let the room draw once, then freeze it
      if (this.disposed || d.fx.disposed || this._tourDust !== d) return;
      const room = this._tourFrame();
      await d.gathered; if (this._tourDust !== d) return;
      d.fx.setTarget(room);
      await d.fx.assemble(1600 * this._dustTiming()); if (this._tourDust !== d) return;
      this._tourDust = null; d.fx.fadeAway(300);
    });
  }
  _tourDustOut() {                                  // runs while the room is still on screen
    if (this._tourDust) { this._tourDust.fx.dispose(); this._tourDust = null; }
    const back = this._tourBack; if (!back) return;
    const fx = this._makeDust(); if (!fx) return;
    try { fx.setSource(this._tourFrame()); } catch { fx.dispose(); return; }
    const d = this._tourDust = { fx };
    (async () => {
      await fx.gather(back.point, 1500 * this._dustTiming()); if (this._tourDust !== d) return;
      fx.setTarget(back.image);
      await fx.assemble(1600 * this._dustTiming()); if (this._tourDust !== d) return;
      this._tourDust = null; fx.fadeAway(300);
    })();
  }
  _tourDustSettle() {
    const back = this._tourBack; this._tourBack = null;
    if (this._tourDust?.gathered) {
      this._tourDust.fx.dispose();
      this._tourDust = null;
    }
    if (back?.isPhoto) {                              // land back on the render photo, as before the tour
      const img = back.image; img.style.opacity = ''; img.style.transition = 'opacity 1.2s ease';
      this.el.insertBefore(img, this.vignette);
      this.photo = this._returnedPhoto = img;
    }
  }

  _dustTiming() {
    return this.el.clientWidth < 760 ? 0.7 : 1;
  }

  _makeDust() {
    if (this.reduce || this._dustUnavailable) return null;
    this._floorDust?.dispose();
    try {
      return (this._floorDust = new GoldenParticles(this.el, { zIndex: 2 }));
    } catch {
      this._dustUnavailable = true;
      return null;
    }
  }

  _renderFloorPanorama() {
    const { yaw, pitch, fov } = this.look;
    this.panoCam.fov = fov;
    this.panoCam.updateProjectionMatrix();
    this.panoCam.rotation.set(pitch, yaw, 0, 'YXZ');
    this.renderer.render(this.panoScene, this.panoCam);
  }

  _enterPano(fl) {
    this._entering = true;
    this.flash.style.opacity = 1;
    this._later(() => {
      this.mode = 'pano'; this.panoFloor = fl; this._outAcc = 0;
      this._loadPano(fl);
      this.vignette.style.opacity = 0; this.labels.style.opacity = 0;
      this._panoBusy = true; this._later(() => (this._panoBusy = false), 900);
      this.flash.style.opacity = 0; this._entering = false;
      this.o.onEnterFloor?.(fl);
    }, 460);
  }
  exitPanorama() {
    if (this.mode !== 'pano' || this._entering) return;
    this._entering = true;
    this.flash.style.opacity = 1;
    this._later(() => {
      this.mode = 'flying'; this._auto = false;
      this.progress = 0.97; this.targetProgress = 0;          // fly back out
      this.flash.style.opacity = 0; this._entering = false;
      const fl = this.panoFloor; this.panoFloor = null;
      this.o.onExitFloor?.(fl);
    }, 460);
  }

  _divePhoto(floor) {
    const width = this.el.clientWidth || 1;
    const height = this.el.clientHeight || 1;
    const src = this.o.projection?.image;
    const image = document.createElement('img');
    image.alt = '';
    const point = { x: width / 2, y: height / 2, width: width * 0.24, height: 12 };
    const bounds = src === WINDOW_BUILDING.image && WINDOW_BUILDING.floors[floor.id];
    if (bounds) {
      const [x, y, w, h] = bounds;
      const scale = Math.max(width / WINDOW_BUILDING.width, height / WINDOW_BUILDING.height);
      point.x = (width - WINDOW_BUILDING.width * scale) / 2 + (x + w / 2) * scale;
      point.y = (height - WINDOW_BUILDING.height * scale) / 2 + (y + h / 2) * scale;
      point.width = w * scale;
      point.height = h * scale;
    } else {
      this.camera.updateMatrixWorld();
      const center = new THREE.Vector3((floor.x[0] + floor.x[1]) / 2, (floor.bottom + floor.top) / 2,
        (floor.z[0] + floor.z[1]) / 2).project(this.camera);
      point.x = clamp((center.x + 1) / 2, 0.08, 0.92) * width;
      point.y = clamp((1 - center.y) / 2, 0.08, 0.92) * height;
    }
    if (src) image.src = src;
    else {
      this.renderer.render(this.mode === 'pano' ? this.panoScene : this.scene,
        this.mode === 'pano' ? this.panoCam : this.camera);
      image.src = this.renderer.domElement.toDataURL('image/jpeg', 0.9);
    }
    image.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;object-fit:cover;pointer-events:none;';
    image.style.transformOrigin = `${point.x}px ${point.y}px`;
    return { image, point, scale: this.el.clientWidth < 760 ? 0.65 : 1 };
  }

  _diveIn(dive) {
    const { image, point, scale } = dive;
    this.el.insertBefore(image, this.vignette);
    dive.started = performance.now();

    const line = dive.line = document.createElement('div');
    line.style.cssText = `position:absolute;left:${point.x - point.width / 2}px;top:${point.y - 1}px;width:${point.width}px;height:2px;`
      + 'pointer-events:none;background:#E3C58F;box-shadow:0 0 10px 2px #e3c58fd9,0 0 24px 5px #b08d5773;';
    const shine = document.createElement('div');
    shine.style.cssText = 'position:absolute;inset:-3px 0;background:linear-gradient(90deg,transparent,#fff6e4,transparent);'
      + 'background-size:32% 100%;background-repeat:no-repeat;';
    line.append(shine);
    this.el.insertBefore(line, this.vignette);

    const glow = dive.glow = document.createElement('div');
    glow.style.cssText = 'position:absolute;inset:0;pointer-events:none;opacity:0;mix-blend-mode:screen;'
      + `background:radial-gradient(ellipse ${point.width}px ${Math.max(32, point.height * 6)}px at ${point.x}px ${point.y}px,#ffe3b6aa,transparent);`;
    this.el.insertBefore(glow, this.vignette);
    line.animate([
      { transform: 'scaleX(0)', opacity: 0 }, { transform: 'scaleX(1)', opacity: 1, offset: 0.42 },
      { transform: 'scaleX(1.45) scaleY(2)', opacity: 0 },
    ], { duration: 1050 * scale, easing: 'ease-in-out', fill: 'both' });
    shine.animate([{ backgroundPositionX: '-50%' }, { backgroundPositionX: '150%' }],
      { duration: 650 * scale, delay: 90 * scale, fill: 'both' });
    dive.zoom = image.animate([
      { transform: 'scale(1)', filter: 'blur(0px) brightness(1)' },
      { transform: 'scale(1.85)', filter: 'blur(1px) brightness(1.07)' },
    ], { delay: 480 * scale, duration: 1500 * scale, easing: 'cubic-bezier(.5,0,.35,1)', fill: 'both' });
    glow.animate([{ opacity: 0 }, { opacity: 0.55, offset: 0.55 }, { opacity: 0 }],
      { delay: 480 * scale, duration: 1800 * scale, fill: 'both' });
  }

  _diveReveal(dive) {
    if (dive.revealed || this.reduce) return;
    dive.revealed = true;
    const wait = Math.max(0, 1330 * dive.scale - (performance.now() - dive.started));
    this._later(() => {
      if (this._dive !== dive || dive.returning) return;
      const style = getComputedStyle(dive.image);
      const { transform, filter } = style;
      dive.zoom.cancel();
      dive.image.animate([
        { transform, filter, opacity: 1 },
        { transform: 'scale(3.4)', filter: 'blur(12px) brightness(1.3)', opacity: 0 },
      ], { duration: 950 * dive.scale, easing: 'ease-in-out', fill: 'forwards' }).onfinish = () => {
        if (this._dive === dive && !dive.returning) this._clearDiveLayers(dive);
      };
    }, wait);
  }

  _diveOut(dive) {
    dive.returning = true;
    this._clearDiveLayers(dive);
    this.el.insertBefore(dive.image, this.vignette);
    if (this.reduce) return;
    dive.image.animate([
      { opacity: 0, transform: 'scale(2.8)', filter: 'blur(10px) brightness(1.25)' },
      { opacity: 1, transform: 'scale(1.7)', filter: 'blur(2px) brightness(1.06)', offset: 0.52 },
      { opacity: 1, transform: 'scale(1)', filter: 'blur(0px) brightness(1)' },
    ], { duration: 1300 * dive.scale, easing: 'cubic-bezier(.22,.8,.24,1)', fill: 'both' });
  }

  _clearDiveLayers(dive) {
    dive.image.getAnimations().forEach(animation => animation.cancel());
    dive.image.remove();
    dive.line?.remove();
    dive.glow?.remove();
  }

  /* ------------------------------------------------------------------ intro + loop */
  _intro() {
    if (this.reduce) return;
    const cam = this.camera, end = cam.position.clone();
    if (this.photo) {
      const c = this.o.projection.camera;
      this._lift = { from: new THREE.Vector3().fromArray(c.position), to: end, tFrom: new THREE.Vector3(c.position[0], c.position[1], 0),
        tTo: this.controls.target.clone(), t0: this.o.holdIntro ? Infinity : performance.now() + 1500, dur: 4200 };
      cam.position.copy(this._lift.from); this.controls.enabled = false; this.controls.autoRotate = false;
      if (!this.o.holdIntro) this.startIntro();
      return;
    }
    const start = new THREE.Vector3(720, 520, 980);
    cam.position.copy(start); this._introT0 = performance.now(); this._introFrom = start; this._introTo = end;
  }
  /** Start the photo-to-3D lift-off (call it yourself when using holdIntro). */
  startIntro() {
    if (this._lift && this._lift.t0 === Infinity) this._lift.t0 = performance.now() + 1500;
    const photo = this.photo;
    this._later(() => { if (photo && this.photo === photo) photo.style.opacity = 0; }, 900);
    this._later(() => { if (photo && this.photo === photo) { photo.remove(); this.photo = null; } }, 2400);
  }
  _stepLift(now) {
    const L = this._lift; if (!L) return false;
    const w = this.el.clientWidth || 1, h = this.el.clientHeight || 1;
    const k = L.t0 === Infinity ? 0 : clamp((now - L.t0) / L.dur, 0, 1), e = ease(k);
    // rise and swing round: move along an arc, aim from the eye-level view up to the tower centre
    const pos = L.from.clone().lerp(L.to, e); pos.y += Math.sin(e * Math.PI) * 60;
    this.camera.position.copy(pos);
    this.camera.lookAt(L.tFrom.clone().lerp(L.tTo, e));
    const a = this._matchedProjection(w, h);
    this.camera.fov = 35; this.camera.aspect = w / h; this.camera.updateProjectionMatrix();
    const b = this.camera.projectionMatrix.clone();
    for (let i = 0; i < 16; i++) this.camera.projectionMatrix.elements[i] = a.elements[i] + (b.elements[i] - a.elements[i]) * e;
    this.camera.projectionMatrixInverse.copy(this.camera.projectionMatrix).invert();
    if (k >= 1) { this._lift = null; this.controls.enabled = true; this.controls.autoRotate = true; this.camera.updateProjectionMatrix(); }
    return true;
  }
  _stepRipple(now) {
    if (!this.ripple) return;
    const active = this.ready && this.mode === 'overview'
      && !this.photo && !this._lift && !this._introT0 && !this._entering
      && !this.current && !this.hovered && !this.external;
    if (!active) {
      if (this._rippleActive) this.ripple.pause();
      this._rippleActive = false; this._rippleStarted = null;
      return;
    }
    if (!this._rippleActive) {
      this._rippleStarted = now; this._rippleActive = true; this.ripple.resume();
    }
    this.ripple.update((now - this._rippleStarted) / 1000);
  }
  _loop(now) {
    this._stepRipple(now);
    if (this.mode === 'flat') {
      if (this.controls.enabled) this.controls.update();
      this.sky.position.copy(this.camera.position); this.stars.position.copy(this.camera.position);
      this.renderer.render(this.scene, this.camera); return;
    }
    this._stepTween(now); this._stepFade(now);
    if (this._introT0) {
      const k = Math.min(1, (now - this._introT0) / 3200), e = 1 - Math.pow(1 - k, 3);
      this.camera.position.lerpVectors(this._introFrom, this._introTo, e);
      if (k >= 1) this._introT0 = null;
    }
    if (!this.reduce) this.clouds.rotation.y += 0.00005;
    this.o.onProgressChange?.(this.mode === 'pano' ? 1 : this.progress);
    if (this.mode === 'pano') {
      const L = this.look;
      L.yaw += (L.tYaw - L.yaw) * 0.12; L.pitch += (L.tPitch - L.pitch) * 0.12; L.fov += (L.tFov - L.fov) * 0.08;
      this._renderFloorPanorama();
      return;
    }
    if (this._stepLift(now)) { /* opening lift-off */ } else if (this.mode === 'flying') this._stepFlight(); else this.controls.update();
    this.sky.position.copy(this.camera.position); this.stars.position.copy(this.camera.position);
    if (this.mode === 'overview') this._placeLabels();
    this.renderer.render(this.scene, this.camera);
  }

  _later(callback, delay) {
    const id = setTimeout(() => { this.timers.delete(id); if (!this.disposed) callback(); }, delay);
    this.timers.add(id); return id;
  }
  _disposeScene(scene) {
    scene.traverse(object => {
      object.geometry?.dispose();
      if (object.material) [].concat(object.material).forEach(material => { material.map?.dispose(); material.dispose(); });
    });
  }
  dispose() {
    this._floorDust?.dispose();
    this.ripple?.dispose(); this.ripple = null;
    this.flatTours?.forEach(tour => tour.dispose());
    this.disposed = true;
    this._mapAbort?.abort(); this.credit?.remove();
    this._removeBearingShortcut?.();
    this.timers.forEach(clearTimeout); this.timers.clear();
    if (this._dive) this._clearDiveLayers(this._dive);
    this.photo?.remove(); this.uni.uProjTex.value?.dispose(); this.scene.environment?.dispose();
    this.renderer.setAnimationLoop(null); this._ro.disconnect();
    const el = this.renderer.domElement;
    el.removeEventListener('pointermove', this._onMove); el.removeEventListener('pointerleave', this._onLeave);
    el.removeEventListener('pointerdown', this._onOrbitInput, true);
    el.removeEventListener('wheel', this._onOrbitInput, true);
    el.removeEventListener('pointerdown', this._onDown); window.removeEventListener('pointerup', this._onUp);
    el.removeEventListener('wheel', this._onWheel);
    el.removeEventListener('pointercancel', this._onCancel);
    el.removeEventListener('lostpointercapture', this._onCancel);
    this.controls.dispose();
    [this.scene, this.panoScene].forEach((s) => s.traverse((o) => { o.geometry?.dispose(); if (o.material) [].concat(o.material).forEach((m) => { m.map?.dispose(); m.dispose(); }); }));
    this.renderer.dispose();
    [el, this.flash, this.vignette, this.labels].forEach((n) => n.remove());
  }
}

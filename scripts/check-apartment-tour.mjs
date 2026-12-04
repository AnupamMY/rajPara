import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as THREE from 'three';
import { gsap } from 'gsap';
import { createFlatTour } from '../src/lib/flatTour.js';
import { createFlatTravelTimeline } from '../src/lib/flatTravelTimeline.js';
import { radarHeading, radarPoint, horizontalFieldOfView, floorMapHeading, floorMapHeadingOffset, floorMapPosition } from '../src/lib/panoramaRadar.js';

// Test the tour lifecycle without requiring a GPU or downloading room textures.
let source = fs.readFileSync(new URL('../src/data/apartmentTour.js', import.meta.url), 'utf8').replaceAll('import.meta.env.BASE_URL', "''");
source = source.replace("from './apartmentMaps.js'", "from '" + new URL('../src/data/apartmentMaps.js', import.meta.url).href + "'").replace("from '../lib/panoramaRadar.js'", "from '" + new URL('../src/lib/panoramaRadar.js', import.meta.url).href + "'");
const { APARTMENT_TOURS } = await import('data:text/javascript;base64,' + Buffer.from(source).toString('base64'));
const events = new Map();
const on = (name, fn) => { if (!events.has(name)) events.set(name, new Set()); events.get(name).add(fn); };
const off = (name, fn) => events.get(name)?.delete(fn);
const storage = new Map();
globalThis.localStorage = { getItem: key => storage.get(key) ?? null, setItem: (key, value) => storage.set(key, value) };
globalThis.window = { addEventListener: on, removeEventListener: off, matchMedia: () => ({ matches: false }) };
globalThis.document = { createElement: () => ({ getContext: () => ({ createRadialGradient: () => ({ addColorStop() {} }), createLinearGradient: () => ({ addColorStop() {} }), beginPath() {}, arc() {}, fill() {}, stroke() {}, moveTo() {}, lineTo() {}, closePath() {}, roundRect() {}, fillText() {}, measureText: text => ({ width: text.length * 10 }) }) }) };
globalThis.requestAnimationFrame = fn => setTimeout(() => fn(performance.now()), 2);
globalThis.cancelAnimationFrame = clearTimeout;
const originalLoader = THREE.TextureLoader.prototype.loadAsync;
THREE.TextureLoader.prototype.loadAsync = async () => new THREE.Texture();
const canvas = { style: {}, clientHeight: 800, addEventListener: on, removeEventListener: off, setPointerCapture() {}, getBoundingClientRect: () => ({ left: 0, top: 0, width: 1000, height: 800 }) };
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(35, 1.25, 1, 6000);
camera.position.set(100, 80, 100); camera.lookAt(0, 30, 0);
const building = new THREE.Mesh(new THREE.BoxGeometry(60, 130, 30), new THREE.MeshStandardMaterial()); building.position.y = 65; scene.add(building);
const controls = { target: new THREE.Vector3(0, 30, 0), enabled: true, update() {} };
const renderer = { domElement: canvas, localClippingEnabled: true, capabilities: { getMaxAnisotropy: () => 1 }, initTexture() {} };
const options = flat => ({ ...flat, scene, camera, building, controls, renderer, storageKey: flat.id, floor: { bottom: 79.45, top: 82.5 }, speed: 1000 });
const closeTo = (a, b, tolerance = 1e-6) => assert(Math.abs(a - b) < tolerance, `${a} differs from ${b}`);
const tours = [];
try {
  assert.equal(APARTMENT_TOURS.length, 2);
  assert.equal(APARTMENT_TOURS.flatMap(flat => flat.rooms.flatMap(room => room.links)).length, 32);
  for (const flat of APARTMENT_TOURS) {
    assert(fs.existsSync(new URL('../public/' + flat.map.image, import.meta.url)));
    assert(flat.map.crop[0] >= 0 && flat.map.crop[1] >= 0);
    assert(flat.map.crop[0] + flat.map.crop[2] <= flat.map.width);
    assert(flat.map.crop[1] + flat.map.crop[3] <= flat.map.height);
    for (const [index, room] of flat.rooms.entries()) {
      assert(room.cameraPosition.left >= 0 && room.cameraPosition.left <= 100);
      assert(room.cameraPosition.top >= 0 && room.cameraPosition.top <= 100);
      assert.deepEqual(room.cameraPosition, floorMapPosition(flat.map.points[index], flat.map.crop));
      const target = flat.map.headingTargets[index];
      const anchor = room.links.find(link => link.to === target);
      assert(anchor, 'Missing doorway reference for ' + room.name);
      const expected = floorMapHeadingOffset(flat.map.points[index], flat.map.points[target], 0);
      closeTo(floorMapHeading(anchor.yaw, room.radarHeadingOffset), expected);
    }
    for (const room of flat.rooms) {
      assert(fs.existsSync(new URL('../public/' + room.image, import.meta.url)), room.image);
      for (const link of room.links) {
        assert(flat.rooms[link.to]);
        const angle = THREE.MathUtils.degToRad(180 + link.yaw);
        const heading = radarHeading(new THREE.Vector3(Math.cos(angle), 0, Math.sin(angle)));
        closeTo(heading, ((link.yaw % 360) + 360) % 360);
      }
    }
  }
  closeTo(radarPoint(0).top, 11); closeTo(radarPoint(90).left, 89);
  closeTo(radarPoint(180).top, 89); closeTo(radarPoint(270).left, 11);
  assert(horizontalFieldOfView(75, 2) > horizontalFieldOfView(75, 1));
  assert(horizontalFieldOfView(40, 1.25) < horizontalFieldOfView(75, 1.25));

  // Match 67Avenue's approach, delayed blend, and held close view.
  const lens = { fov: 75 }, material = { opacity: 0 };
  const timeline = createFlatTravelTimeline({ lens, material, startFov: 75, paused: true });
  closeTo(timeline.duration(), 1.8);
  timeline.totalTime(.1); closeTo(lens.fov, 75); closeTo(material.opacity, 0);
  timeline.totalTime(.6); assert(lens.fov < 75 && lens.fov > 60); closeTo(material.opacity, 0);
  timeline.totalTime(1.05); closeTo(lens.fov, 60); assert(material.opacity > 0 && material.opacity < 1);
  timeline.totalTime(1.8); closeTo(lens.fov, 60); closeTo(material.opacity, 1); timeline.kill();

  for (const flat of APARTMENT_TOURS) {
    const tour = createFlatTour(options(flat)); tours.push(tour);
    const start = camera.position.clone();
    let updates = 0; const unsubscribe = tour.onView(view => { assert(Number.isFinite(view.heading)); assert(view.fov > 0 && view.fov < 180); updates++; });
    await tour.open(); assert.equal(tour.state.status, 'pano'); assert(updates > 1);
    assert.equal(tour.state.autoRotate, true);
    // A stationary pointer over a hotspot previously prevented restart forever.
    const originalIntersect = THREE.Raycaster.prototype.intersectObjects;
    try {
      THREE.Raycaster.prototype.intersectObjects = objects => objects.length ? [{ object: objects[0] }] : [];
      for (const handler of events.get('pointermove')) handler({ target: canvas, clientX: 500, clientY: 400 });
    } finally { THREE.Raycaster.prototype.intersectObjects = originalIntersect; }
    const beforeRotation = camera.quaternion.clone();
    await new Promise(resolve => setTimeout(resolve, 100));
    assert(camera.quaternion.angleTo(beforeRotation) < 1e-7, 'Panorama must stay still during its initial delay.');
    await new Promise(resolve => setTimeout(resolve, 3000));
    assert(camera.quaternion.angleTo(beforeRotation) > .0001, 'Panorama must start rotating after three seconds.');
    tour.setAutoRotate(false);
    const pausedView = camera.quaternion.clone();
    await new Promise(resolve => setTimeout(resolve, 30));
    assert(camera.quaternion.angleTo(pausedView) < 1e-7, 'Pause must stop auto-rotation.');
    tour.setAutoRotate(true); tour.setMarkerMode(true, 1);
    const markerView = camera.quaternion.clone();
    await new Promise(resolve => setTimeout(resolve, 30));
    assert(camera.quaternion.angleTo(markerView) < 1e-7, 'Pointer editing must keep the panorama still.');
    tour.setMarkerMode(false); tour.setAutoRotate(false);
    assert.deepEqual(JSON.parse(tour.exportMarkers()).rooms.map(room => room.links), flat.rooms.map(room => room.links));
    const fov = camera.fov, orientation = camera.quaternion.clone();
    let sawTravel = false;
    const stop = tour.onChange(state => { if (state.traveling) sawTravel = true; });
    await tour.goTo(tour.state.rooms[0].links[0].to);
    assert(sawTravel); assert.equal(tour.state.status, 'pano'); closeTo(camera.fov, fov);
    assert(camera.quaternion.angleTo(orientation) < 1e-6);
    const spheres = []; scene.traverse(o => { if (o.userData.zoom) spheres.push(o); });
    assert(spheres.every(sphere => sphere.userData.zoom.value === 1));
    const active = spheres.find(sphere => sphere.visible && sphere.material.opacity === 1);
    assert(active); assert(active.userData.hotspots.every(h => h.visible && h.material.opacity === 1));
    tour.setMarkerMode(true, (tour.state.roomIndex + 1) % flat.rooms.length);
    const count = tour.state.rooms[tour.state.roomIndex].links.length;
    for (const listener of events.get('dblclick')) listener({ clientX: 620, clientY: 420, preventDefault() {}, stopPropagation() {} });
    assert.equal(tour.state.rooms[tour.state.roomIndex].links.length, count + 1);
    tour.removeMarker(count);
    await tour.close(); assert(camera.position.distanceTo(start) < 1e-8); assert.equal(building.visible, true);
    unsubscribe(); stop(); tour.dispose();
  }
  assert.equal(scene.children.length, 1);
  for (const listeners of events.values()) assert.equal(listeners.size, 0);

  window.matchMedia = () => ({ matches: true });
  const reduced = createFlatTour(options(APARTMENT_TOURS[0])); tours.push(reduced);
  assert.equal(reduced.state.autoRotate, true, 'Requested automatic rotation must work even when system animation effects are disabled.');
  reduced.dispose();
  const disabled = createFlatTour({ ...options(APARTMENT_TOURS[0]), autoRotate: false }); tours.push(disabled);
  assert.equal(disabled.state.autoRotate, false); disabled.dispose();
  window.matchMedia = () => ({ matches: false });

  // Disposing during travel must kill GSAP work and settle the pending promise.
  const interrupted = createFlatTour(options(APARTMENT_TOURS[0])); tours.push(interrupted);
  await interrupted.open();
  const pending = interrupted.next();
  await Promise.resolve(); interrupted.dispose(); await pending;
  assert.equal(scene.children.length, 1);
  console.log('PASS: 32 pointers, both floor-map crops and room positions, doorway heading calibration, radar bearings and FOV, reference timing, stable camera/FOV, pointer editing, three-second auto-rotation delay, pause, pointer-edit stability, reduced-motion preference, and transition disposal.');
} finally {
  tours.forEach(tour => tour.dispose());
  THREE.TextureLoader.prototype.loadAsync = originalLoader;
  gsap.ticker.sleep();
}

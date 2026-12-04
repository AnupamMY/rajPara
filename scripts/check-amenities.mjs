import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as THREE from 'three';
import { gsap } from 'gsap';
import { createFlatTour } from '../src/lib/flatTour.js';
import { imagePoint, importOverviewMarkers, validateOverviewMarkers } from '../src/lib/amenityMarkers.js';
const source = fs.readFileSync(new URL('../src/data/amenityTour.js', import.meta.url), 'utf8').replaceAll('import.meta.env.BASE_URL', "''");
const { AMENITY_SCENES, AMENITY_OVERVIEW, AMENITY_OVERVIEW_POINTERS } = await import('data:text/javascript;base64,' + Buffer.from(source).toString('base64'));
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

const makeOptions = () => ({ scene, camera, renderer, building, floor: { bottom: 0, top: 1 }, flatRect: { x: [-.5,.5], z: [-.5,.5] },
  panoramaOnly: true, textureCacheSize: 3, maxTextureSize: 2048, id: '', rooms: AMENITY_SCENES, storageKey: 'amenities-test', speed: 1000 });
let tour;
try {
  assert.equal(AMENITY_SCENES.length, 12);
  for (const asset of [AMENITY_OVERVIEW, ...AMENITY_SCENES.flatMap(item => [item.image, item.thumbnail])]) assert(fs.existsSync(new URL('../public/' + asset, import.meta.url)), asset);
  assert.deepEqual(validateOverviewMarkers(AMENITY_OVERVIEW_POINTERS, AMENITY_SCENES), AMENITY_OVERVIEW_POINTERS);
  const exported = JSON.stringify({ version: 1, type: 'rajpara-amenity-overview', markers: AMENITY_OVERVIEW_POINTERS });
  assert.deepEqual(importOverviewMarkers(exported, AMENITY_SCENES), AMENITY_OVERVIEW_POINTERS);
  assert.throws(() => importOverviewMarkers(JSON.stringify({ version: 1, type: 'wrong', markers: [] }), AMENITY_SCENES));
  for (const marker of [{ sceneId: 'missing', left: 50, top: 50 }, { sceneId: 'gym', left: -1, top: 10 }, { sceneId: 'gym', left: 5, top: 101 }]) assert.throws(() => validateOverviewMarkers([marker], AMENITY_SCENES));
  assert.throws(() => validateOverviewMarkers([AMENITY_OVERVIEW_POINTERS[0], AMENITY_OVERVIEW_POINTERS[0]], AMENITY_SCENES));
  assert.deepEqual(imagePoint(350, 150, { left: 100, top: 50, width: 500, height: 200 }), { left: 50, top: 50 });
  assert.equal(imagePoint(0, 0, { width: 0, height: 0 }), null);
  const before = camera.position.clone();
  tour = createFlatTour(makeOptions());
  await tour.open(); assert.equal(tour.state.status, 'pano'); assert.equal(tour.state.roomIndex, 0);
  // Standalone amenities must never build or split the tower.
  assert.equal(scene.children.length, 2); assert.equal(building.visible, true);
  for (let index = 0; index < AMENITY_SCENES.length; index++) {
    if (index) await tour.goTo(index);
    assert.equal(tour.state.roomIndex, index); assert.equal(tour.state.status, 'pano');
    const target = (index + 1) % AMENITY_SCENES.length;
    tour.setMarkerMode(true, target);
    for (const fn of events.get('dblclick')) fn({ clientX: 620, clientY: 420, preventDefault() {}, stopPropagation() {} });
    assert.equal(tour.state.rooms[index].links.length, 1);
    assert.equal(tour.state.rooms[index].links[0].to, target);
    tour.setMarkerMode(false);
  }
  const json = tour.exportMarkers();
  tour.removeMarker(0); assert.equal(tour.state.rooms.at(-1).links.length, 0);
  tour.importMarkers(json); assert.equal(tour.state.rooms.at(-1).links.length, 1);
  assert.throws(() => tour.importMarkers(JSON.stringify({ ...JSON.parse(json), apartmentId: 'flat04' })));
  await tour.close(); assert.equal(tour.state.status, 'idle'); assert(camera.position.distanceTo(before) < 1e-8);
  await tour.open(5); assert.equal(tour.state.roomIndex, 5); await tour.close(); tour.dispose();
  assert.equal(scene.children.length, 1);
  tour = createFlatTour(makeOptions()); assert(tour.state.rooms.every(room => room.links.length === 1)); tour.dispose();
  THREE.TextureLoader.prototype.loadAsync = async () => { throw new Error('Offline'); };
  tour = createFlatTour(makeOptions()); await tour.open(); assert.equal(tour.state.status, 'idle'); assert(tour.state.error);
  THREE.TextureLoader.prototype.loadAsync = async () => new THREE.Texture();
  await tour.open(); assert.equal(tour.state.status, 'pano'); tour.dispose();
  assert.equal(scene.children.length, 1);
  for (const listeners of events.values()) assert.equal(listeners.size, 0);
  console.log('PASS: all 12 amenities and thumbnails, overview placement / import validation, every panorama, per-scene pointers, persistence, export / import, retry, close / reopen, and cleanup.');
} finally { tour?.dispose(); THREE.TextureLoader.prototype.loadAsync = originalLoader; gsap.ticker.sleep(); }

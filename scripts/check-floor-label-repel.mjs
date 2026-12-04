import assert from 'node:assert/strict';
import fs from 'node:fs';
const effects = [];
globalThis.__floorLabelEffect = effect => effects.push(effect);
const source = fs.readFileSync(new URL('../src/components/useFloorLabelRepel.js', import.meta.url), 'utf8')
  .replace("import { useEffect } from 'react'", 'const useEffect = globalThis.__floorLabelEffect');
const { default: useFloorLabelRepel } = await import('data:text/javascript;base64,' + Buffer.from(source).toString('base64'));
const stageHandlers = new Map(), windowHandlers = new Map(), motionHandlers = new Map(), frames = new Map();
let frameId = 0, labels = [];
const motion = { matches: false, addEventListener: (name, fn) => motionHandlers.set(name, fn), removeEventListener: name => motionHandlers.delete(name) };
globalThis.window = { matchMedia: () => motion, addEventListener: (name, fn) => windowHandlers.set(name, fn), removeEventListener: name => windowHandlers.delete(name) };
globalThis.requestAnimationFrame = fn => { const id = ++frameId; frames.set(id, fn); return id; };
globalThis.cancelAnimationFrame = id => frames.delete(id);
const stage = { querySelectorAll: () => labels, contains: label => labels.includes(label), addEventListener: (name, fn) => stageHandlers.set(name, fn), removeEventListener: name => stageHandlers.delete(name) };
const parent = { getBoundingClientRect: () => ({ left: 0, top: 0 }) };
function label() { const props = new Map(); return { offsetParent: parent, isConnected: true, offsetLeft: 10, offsetTop: 10, offsetWidth: 20, offsetHeight: 20, classList: { contains: () => false }, props,
  style: { setProperty: (key, value) => props.set(key, value), removeProperty: key => props.delete(key) } }; }
function paint() { const pending = [...frames.values()]; frames.clear(); pending.forEach(fn => fn()); }
function move() { stageHandlers.get('pointermove')({ pointerType: 'mouse', clientX: 25, clientY: 25 }); }
useFloorLabelRepel({ current: stage }, true); const cleanup = effects.pop()();
const old = label(); labels = [old]; move(); paint(); assert.equal(old.props.size, 2);
// Reproduce the reported race: the parent disappears after pointermove, before RAF.
move(); old.offsetParent = null; assert.doesNotThrow(paint); assert.equal(old.props.size, 0);
old.isConnected = false; move(); assert.doesNotThrow(paint);
// Labels remounted by React must animate even though they did not exist at effect setup.
const replacement = label(); labels = [replacement]; move(); paint(); assert.equal(replacement.props.size, 2);
motion.matches = true; motionHandlers.get('change')(); assert.equal(replacement.props.size, 0);
motion.matches = false; move(); assert.equal(frames.size, 1); cleanup(); assert.equal(frames.size, 0);
assert.equal(stageHandlers.size, 0); assert.equal(windowHandlers.size, 0); assert.equal(motionHandlers.size, 0);
assert.doesNotThrow(paint);
console.log('PASS: null offsetParent, detached labels, remounted labels, reduced motion and RAF/listener cleanup.');

import test from 'node:test'
import assert from 'node:assert/strict'
import { coastFrame, easeFrame, wrapFrame } from './kinetic.js'

test('coasting has consistent travel and friction at different refresh rates', () => {
  function simulate(rate) {
    let state = { position: 199, velocity: 0.1 }
    for (let i = 0; i < rate; i++) state = coastFrame(state.position, state.velocity, 1000 / rate)
    return state
  }
  const a = simulate(60), b = simulate(120)
  assert.ok(Math.abs(a.position - b.position) < 1e-9)
  assert.ok(Math.abs(a.velocity - b.velocity) < 1e-9)
  assert.ok(a.position > 199 && a.velocity > 0 && a.velocity < 0.1)
})

test('drag easing converges without overshoot and is refresh-rate independent', () => {
  function simulate(rate) {
    let position = 0
    for (let i = 0; i < rate; i++) position = easeFrame(position, 10, 1000 / rate)
    return position
  }
  assert.ok(Math.abs(simulate(60) - simulate(120)) < 1e-9)
  assert.ok(simulate(60) > 0 && simulate(60) < 10)
})

test('unwrapped motion preserves travel across multiple sequence boundaries', () => {
  assert.equal(wrapFrame(601.5, 200), 1.5)
  assert.equal(wrapFrame(-401.5, 200), 198.5)
  const backward = coastFrame(0, -0.1, 1000 / 60)
  assert.ok(backward.position < 0 && backward.velocity > -0.1)
})

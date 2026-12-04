import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createGridNavigator } from './buildingGrid.js'
const frames = JSON.parse(readFileSync(new URL('../pages/buildingFrames.json', import.meta.url), 'utf8').replace(/^\uFEFF/, ''))
const navigate = createGridNavigator(frames)
const index = (h, v) => frames.indexOf(`assets/tower/H${h}-V${v}.jpg`)

test('horizontal navigation preserves V even on reversed sequence rows', () => {
  for (const v of [5, 6]) {
    assert.equal(navigate(index(10, v), 1, 0), index(11, v))
    assert.equal(navigate(index(10, v), -1, 0), index(9, v))
  }
})

test('vertical navigation preserves H', () => {
  assert.equal(navigate(index(10, 6), 0, -1), index(10, 5))
  assert.equal(navigate(index(10, 6), 0, 1), index(10, 7))
})

test('grid boundaries keep the current view', () => {
  assert.equal(navigate(index(1, 1), -1, 0), index(1, 1))
  assert.equal(navigate(index(1, 1), 0, -1), index(1, 1))
  assert.equal(navigate(index(20, 10), 1, 0), index(20, 10))
  assert.equal(navigate(index(20, 10), 0, 1), index(20, 10))
})

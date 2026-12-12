import test from 'node:test'
import assert from 'node:assert/strict'
import { flight, advance, roll, steer, speed, nose } from './flight.js'

function cross(g, lane = 2) {
  g.gates[0] = { x: nose + 0.5, lane, storm: [1] }
  advance(g, 0.05)
}

test('A crossing scores once; chain caps at nine and breaks on a miss', () => {
  const g = flight()
  cross(g)
  advance(g, 0.04)
  assert.equal(g.score, 100)
  for (let i=0; i<9; i++) cross(g)
  assert.equal(g.score, 5400)
  cross(g, 0)
  assert.equal(g.chain, 0)
  assert.equal(g.lives, 3)
})

test('Roll protects one crossing and requires three rings to recharge', () => {
  const g = flight()
  cross(g)
  steer(g,-1)
  roll(g)
  cross(g)
  assert.equal(g.lives, 3)
  assert.equal(g.chain, 1)
  for (let i=0; i<10; i++) advance(g,0.05)
  roll(g)
  cross(g)
  assert.equal(g.lives, 2)
  steer(g,1)
  for (let i=0; i<3; i++) cross(g)
  assert.equal(g.charge, 3)
})

test('Steering stops at edges; losing the last life freezes flight', () => {
  const g = flight()
  steer(g,9); assert.equal(g.lane,4)
  steer(g,-9); assert.equal(g.lane,0)
  steer(g,1)
  for (let i=0; i<3; i++) cross(g)
  assert.equal(g.lives,0)
  const snapshot = structuredClone(g)
  advance(g,0.05)
  assert.deepEqual(g,snapshot)
})

test('Every gate has a reachable ring even at full speed', () => {
  const g = flight()
  let previous = g.lane
  for (let i=0; i<3000; i++) {
    const t = g.gates.find(t => t.x > nose)
    assert.ok(Math.abs(previous-t.lane)<=2)
    assert.ok(!t.storm.includes(t.lane))
    previous = g.lane = t.lane
    advance(g,0.04)
  }
  assert.equal(speed(g),40)
  assert.equal(g.lives,3)
  assert.equal(g.score,900*g.passed-3600)
})

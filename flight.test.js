import test from 'node:test'
import assert from 'node:assert/strict'
import { advance, flight, pulse, W, H } from './flight.js'
import { render } from './art.js'

test('Movement is normalized and bounded; pause freezes all actions', () => {
  const g = flight()
  advance(g,0.1,1,-1)
  assert.ok(Math.abs(Math.hypot(g.x-32,g.y-54)-7.6)<0.01)
  advance(g,1,-1,-1)
  assert.ok(g.x>0 && g.y>0)
  g.mode = 'pause'
  const snapshot = structuredClone(g)
  advance(g,1,1,1)
  pulse(g)
  assert.deepEqual(g,snapshot)
})

test('EMP clears enemy shots once and protects against immediate contact', () => {
  const g = flight()
  const orb = () => ({ x:g.x, y:g.y, vx:0, vy:0 })
  g.orbs.push(orb())
  pulse(g)
  assert.equal(g.orbs.length,0)
  g.orbs.push(orb())
  pulse(g)
  assert.equal(g.orbs.length,1)
  advance(g,1)
  assert.equal(g.lives,4)
  g.orbs.push(orb(),orb())
  advance(g,0.02)
  assert.equal(g.lives,3)
})

test('First formation drops KIPAS; doing nothing eventually ends the run', () => {
  const g = flight()
  advance(g,6)
  assert.equal(g.power,'KIPAS')
  assert.ok(g.score>0)
  advance(g,120)
  assert.equal(g.mode,'over')
  const score = g.score
  advance(g,1)
  assert.equal(g.score,score)
})

test('A pilot can finish the full route using only movement and EMP', () => {
  const g = flight()
  const seen = new Set()
  for (let i=0;i<3000 && g.mode==='play';i++) {
    const target = g.foes.filter(f=>f.x>40).sort((a,b)=>a.x-b.x)[0]
    const danger = g.orbs.find(o=>o.x>30 && o.x<58 && Math.abs(o.y-g.y)<8)
    if (danger) pulse(g)
    let y = g.drops[0]?.y ?? target?.y ?? 54
    if (danger && g.invincible<=0) y = g.y+(danger.y>g.y ? -10 : 10)
    advance(g,1/30,0,Math.abs(y-g.y)>3 ? Math.sign(y-g.y) : 0)
    seen.add(g.power)
    if (i%150===0) assert.equal(render(g).length,W*H)
  }
  assert.deepEqual([...seen],['NADI','KIPAS','ARUS'])
  assert.equal(g.wave,12)
  assert.equal(g.mode,'won')
  assert.ok(g.score>=10000)
})

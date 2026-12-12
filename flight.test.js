import test from 'node:test'
import assert from 'node:assert/strict'
import { advance, enter, flight, levels, pulse, W, H } from './flight.js'
import { FACE_H, FACE_W, portrait, render } from './art.js'

// A pilot that chases the next target, dodges incoming shots and uses EMP when pinned.
function pilot(g) {
  const boss = g.foes.find(f=>f.boss)
  const target = boss ?? g.foes.filter(f=>f.x>24).sort((a,b)=>a.x-b.x)[0]
  let y = target?.y ?? 54
  if (g.drops.length) y = g.drops[0].y
  let danger
  for (const o of g.orbs) {
    if (Math.abs(o.y-g.y)<12 && o.x>g.x-12 && o.x<g.x+34) { danger = o; break }
  }
  if (danger) {
    y = g.y+(danger.y>g.y ? -14 : 14)
    if (Math.abs(danger.x-g.x)<14 && Math.abs(danger.y-g.y)<8) pulse(g)
  }
  for (const f of g.foes) {
    if (f.boss) continue
    if (f.x>g.x-16 && f.x<g.x+30 && Math.abs(f.y-g.y)<11 &&
      (f.kind==='dasher' || f.type==='pincer' || f.age<2)) {
      y = g.y+(f.y>g.y ? -13 : 13)
    }
  }
  advance(g, 1/30, 0, Math.abs(y-g.y)>3 ? Math.sign(y-g.y) : 0)
}
function fly(g, limit=9000) {
  let steps = 0
  while (g.mode==='play' && steps<limit) { pilot(g); steps++ }
  return steps
}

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
  advance(g,7)
  assert.equal(g.power,'KIPAS')
  assert.ok(g.score>0)
  advance(g,120)
  assert.equal(g.mode,'over')
  const score = g.score
  advance(g,1)
  assert.equal(g.score,score)
})

test('Retry starts the same route with the route-entry score, so no score farming', () => {
  const g = flight(0)
  advance(g,120)
  assert.equal(g.mode,'over')
  assert.ok(g.score>0)
  assert.equal(g.base,0)
  const again = enter(g)
  assert.equal(again.level,0)
  assert.equal(again.mode,'play')
  assert.equal(again.score,0)
  assert.equal(again.base,0)
  // A route entered with carried score keeps that score as its floor.
  const later = flight(1, 12345)
  later.score = 20000
  later.mode = 'over'
  assert.equal(enter(later).score,12345)
  assert.equal(enter(later).level,1)
})

test('The campaign clears all three routes and ends after the third boss', () => {
  const seen = []
  let g = flight(), level = 0
  while (level<3) {
    assert.equal(g.level,level)
    assert.equal(g.base,level===0 ? 0 : g.score, 'score carries between routes')
    seen.push(`${g.level}:${levels[g.level].bossName}`)
    fly(g)
    if (g.mode==='won') break
    assert.equal(g.mode,'clear',`route ${level+1} cleared`)
    assert.equal(g.radio.text.includes('Rute aman'),true)
    const next = enter(g)
    assert.equal(next.level,level+1)
    assert.equal(next.base,g.score)
    g = next
    level++
  }
  assert.equal(g.mode,'won')
  assert.equal(g.level,2)
  assert.deepEqual(seen,['0:PARI HITAM','1:NAGA ALAS','2:GURITA KOMODO'])
  assert.ok(g.score>20000)
  assert.equal(enter(g).level,0)
})

test('Each route has its own backdrop, formations and boss warning', () => {
  for (let i=0;i<levels.length;i++) {
    const g = flight(i)
    assert.ok(render(g).length===W*H,`route ${i+1} renders a full canvas`)
    assert.equal(g.radio.text,levels[i].intro)
    const kinds = new Set(levels[i].route.map(r=>r[1]))
    assert.ok(kinds.size>=4,`route ${i+1} mixes formations`)
    g.wave = levels[i].route.length
    g.next = 0
    advance(g,0.02)
    const boss = g.foes.find(f=>f.boss)
    assert.equal(boss.kind,levels[i].boss)
    assert.equal(g.radio.text,levels[i].warning)
  }
  assert.ok(levels[0].route.length<levels[1].route.length)
  assert.ok(levels[1].route.length<levels[2].route.length)
  assert.ok(levels[2].route.some(r=>r[1]==='dasher'))
  assert.ok(levels[1].route.some(r=>r[1]==='pincer'))
})

test('Radio speaks once per event: low lives and full EMP', () => {
  const g = flight()
  g.lives = 2
  g.invincible = 0
  g.orbs.push({ x:g.x, y:g.y, vx:0, vy:0 })
  advance(g,0.02)
  assert.equal(g.lives,1)
  assert.match(g.radio.text,/Nyawa kritis/)
  const text = g.radio.text
  g.invincible = 0
  g.orbs.push({ x:g.x, y:g.y, vx:0, vy:0 })
  advance(g,0.02)
  assert.equal(g.radio.text,text,'no repeat while the line still shows')
  g.radio.t = 0
  g.invincible = 0
  g.orbs.push({ x:g.x, y:g.y, vx:0, vy:0 })
  advance(g,0.02)
  assert.equal(g.mode,'over')
  assert.equal(g.radio.text,text,'the last line stays on screen')
})

test('Radio reports a full EMP after a kill, without cutting a fresh line', () => {
  const g = flight()
  g.wave = 0
  g.next = 0
  advance(g,0.02)
  const fresh = g.radio.text
  const foe = g.foes[0]
  g.foes = [foe]
  foe.x = 150
  foe.hp = 1
  g.shots = [{ x:foe.x-20, y:foe.y, vy:0 }]
  advance(g,0.2)
  assert.equal(g.radio.text,fresh,'intro line is still fresh')
  g.radio.t = 0
  g.next = 0
  advance(g,0.02)
  const second = g.foes[0]
  g.foes = [second]
  second.x = 150
  second.hp = 1
  g.shots = [{ x:second.x-20, y:second.y, vy:0 }]
  advance(g,0.2)
  assert.match(g.radio.text,/EMP penuh/)
})

test('Splitter breaks into two minis when destroyed', () => {
  const g = flight(1)
  g.wave = levels[1].route.findIndex(r=>r[1]==='splitter')
  g.next = 0
  advance(g,0.02)
  const splitter = g.foes.find(f=>f.kind==='splitter')
  assert.ok(splitter)
  g.foes = [splitter]
  splitter.x = 150
  splitter.hp = 1
  g.shots = [{ x:splitter.x-20, y:splitter.y, vy:0 }]
  advance(g,0.2)
  const minis = g.foes.filter(f=>f.kind==='mini')
  assert.equal(minis.length,2)
})

test('Gurita Komodo takes damage only when its core is open', () => {
  const g = flight(2)
  g.wave = levels[2].route.length
  g.next = 0
  advance(g,0.02)
  const boss = g.foes.find(f=>f.boss)
  boss.armored = true
  boss.window = 99
  advance(g,1.2)
  assert.ok(boss.x<W-20,'boss has entered the screen')
  boss.hp = 50
  g.shots = [{ x:boss.x-20, y:boss.y, vy:0 }]
  advance(g,0.1)
  assert.equal(boss.hp,50,'armored core blocks the hit')
  boss.armored = false
  g.shots = [{ x:boss.x-20, y:boss.y, vy:0 }]
  advance(g,0.1)
  assert.equal(boss.hp,49,'open core takes the hit')
})

test('Naga Alas locks on, then lunges across the player line', () => {
  const g = flight(1)
  g.wave = levels[1].route.length
  g.next = 0
  advance(g,0.02)
  const boss = g.foes.find(f=>f.boss)
  let lunged = false
  for (let i=0;i<600 && !lunged;i++) { advance(g,1/30,0,0); lunged = boss.state==='lunge' }
  assert.ok(lunged,'naga reaches its lunge state')
  assert.ok(boss.x<186)
})

test('Operator portrait is pixel art with a closed and an open mouth', () => {
  const quiet = portrait(0.1, false)
  const talk = portrait(0.1, true)
  assert.equal(quiet.length,FACE_W*FACE_H)
  assert.ok(quiet.some((c,i)=>c!==talk[i]),'talking moves mouth pixels')
  assert.ok(quiet.every(c=>c>=0 && c<=0xffffff))
})

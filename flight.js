export const W = 192, H = 108
export const bossHP = 90
const clamp = (n, min, max) => Math.max(min, Math.min(max, n))
const near = (a, b, r) => (a.x-b.x)**2 + (a.y-b.y)**2 < r*r

export function flight() {
  return { x: 32, y: 54, bank: 0, lives: 4, score: 0, combo: 0, chainTime: 0,
    mode: 'play', time: 0, wave: 0, next: 0.25, fire: 0, invincible: 0,
    power: 'NADI', energy: 100, pulse: 0, label: '', notice: 0,
    foes: [], shots: [], orbs: [], drops: [], effects: [] }
}

function flash(g, label) {
  g.label = label
  g.notice = 1.1
}

function burst(g, obj, size, color) {
  g.effects.push({ x: obj.x, y: obj.y, size, color, age: 0 })
}

export function pulse(g) {
  if (g.mode !== 'play' || g.energy < 100) return
  g.energy = 0
  g.pulse = 0.55
  g.invincible = Math.max(0.85, g.invincible)
  for (const o of g.orbs) burst(g, o, 4, 0x63fffb)
  g.orbs = []
}

// [entry height, formation, cargo]. The first convoy crosses the starting line.
const route = [
  [54,'line','KIPAS'], [26,'dive'], [78,'vee'], [52,'guard','ARUS'],
  [21,'dive'], [76,'line','HATI'], [35,'guard','KIPAS'], [52,'vee'],
  [80,'dive','ARUS'], [42,'guard'], [62,'vee','HATI'], [25,'dive','KIPAS']
]

function convoy(g) {
  if (g.wave === route.length) {
    g.foes.push({ x: 218, y: 54, age: 0, hp: bossHP, boss: true, fire: 2, volley: 0 })
    g.next = Infinity
    return
  }
  const [y, type, cargo] = route[g.wave++]
  const count = type === 'guard' ? 3 : 5
  for (let i=0; i<count; i++) {
    const offset = type === 'vee' ? (i-2)*10 : type === 'guard' ? (i-1)*17 : 0
    const x = W+7 + (type === 'vee' ? Math.abs(i-2)*13 : type === 'guard' ? 0 : i*14)
    const heavy = type === 'guard' && i===1
    g.foes.push({ x, y: y+offset, base: y+offset, age: 0, type, heavy,
      hp: heavy ? 7 : 2, fire: i%2 || g.wave===1 ? Infinity : 1.1+i*0.2,
      cargo: i===Math.floor(count/2) ? cargo : null })
  }
  g.next = g.wave === route.length ? 7 : g.wave < 5 ? 4 : 3.5
}

function orb(g, f, angle, speed) {
  g.orbs.push({ x: f.x, y: f.y, vx: Math.cos(angle)*speed, vy: Math.sin(angle)*speed })
}

function moveFoe(g, f, dt) {
  f.age += dt
  f.hit = Math.max(0, (f.hit || 0)-dt)
  f.fire -= dt
  if (f.boss) {
    f.x = Math.max(153, f.x-40*dt)
    f.y = 54 + 29*Math.sin(f.age*1.25)
    if (f.fire <= 0) {
      const angry = f.hp <= bossHP/2
      const aimed = f.volley++ % 3 === 2
      const angle = aimed ? Math.atan2(g.y-f.y,g.x-f.x) : Math.PI + Math.sin(f.age*3)*0.25
      const n = aimed ? 1 : angry ? 5 : 3
      for (let i=-n; i<=n; i++) orb(g, f, angle + i*(aimed ? 0.13 : 0.23), aimed ? 66 : 42)
      f.fire = angry ? 0.79 : 1.17
    }
  } else {
    f.x -= dt*(f.type==='dive' ? 47 : f.type==='guard' ? 27 : 36)
    f.y = f.type==='dive' ? f.base + (54-f.base)*(1-Math.cos(f.age*1.6))
      : f.type==='line' ? f.base - 0.8*Math.max(0,f.x-146) + 2*Math.sin(f.age*2)
      : f.base + Math.sin(f.age*2)*10
    if (f.fire <= 0 && f.x < W-6 && f.x > g.x+14) {
      orb(g, f, Math.atan2(g.y-f.y,g.x-f.x), 37)
      f.fire = f.heavy ? 1.25 : Infinity
    }
  }
}

function damage(g) {
  if (g.invincible > 0 || !g.lives) return
  g.lives--
  g.invincible = 1.65
  g.combo = 0
  burst(g, g, 14, 0xff5738)
  if (!g.lives) g.mode = 'over'
}

function defeat(g, f) {
  g.combo = Math.min(9, g.combo+1)
  g.chainTime = 1.8
  g.score += f.boss ? 10000 : (f.heavy ? 300 : 100)*g.combo
  g.energy = Math.min(100, g.energy+8)
  burst(g, f, f.boss ? 36 : f.heavy ? 19 : 12, 0xff852b)
  if (f.cargo) g.drops.push({ x: f.x, y: f.y, type: f.cargo })
  if (f.boss) {
    g.mode = 'won'
    g.orbs = []
  }
}

function step(g, dt, dx, dy) {
  g.time += dt
  g.next -= dt
  g.fire -= dt
  g.invincible -= dt
  g.pulse -= dt
  g.notice -= dt
  g.chainTime -= dt
  if (g.chainTime <= 0) g.combo = 0
  g.energy = Math.min(100, g.energy+dt*4)
  const distance = dt*76/Math.max(1,Math.hypot(dx,dy))
  g.x = clamp(g.x+dx*distance, 11, 132)
  g.y = clamp(g.y+dy*distance, 7, H-8)
  g.bank += (dy-g.bank)*dt*12
  if (g.next <= 0) convoy(g)
  if (g.fire <= 0) {
    const fan = g.power==='KIPAS'
    for (const vy of fan ? [-45,0,45] : [0]) {
      g.shots.push({ x: g.x+7, y: g.y, vy, seek: g.power==='ARUS' })
    }
    g.fire += fan ? 0.15 : g.power==='ARUS' ? 0.105 : 0.115
  }
  for (const f of g.foes) {
    moveFoe(g, f, dt)
    if (near(f, g, f.boss ? 16 : f.heavy ? 8 : 6)) damage(g)
  }
  if (!g.lives) return
  for (const s of g.shots) {
    if (s.seek) {
      let target
      for (const f of g.foes) {
        if (f.hp>0 && f.x>s.x && (!target || f.x<target.x)) target = f
      }
      if (target) s.vy = clamp((target.y-s.y)*12,-110,110)
    }
    s.x += dt*166
    s.y += dt*s.vy
    const f = g.foes.find(f => f.hp>0 && f.x<W-5 && near(s,f,f.boss ? 15 : f.heavy ? 8 : 5))
    if (!f) continue
    s.dead = true
    f.hit = 0.06
    f.hp--
    burst(g, s, 4, 0xffe766)
    if (!f.hp) defeat(g, f)
  }
  g.foes = g.foes.filter(f => f.hp>0 && f.x>-12)
  g.shots = g.shots.filter(s => !s.dead && s.x<W && s.y>=0 && s.y<H)
  for (const o of g.orbs) {
    o.x += o.vx*dt
    o.y += o.vy*dt
    if (near(o,g,3.6)) {
      damage(g)
      o.dead = true
    }
  }
  g.orbs = g.orbs.filter(o => !o.dead && o.x>0 && o.x<W && o.y>=0 && o.y<H)
  if (!g.lives) return
  for (const d of g.drops) {
    d.x -= 31*dt
    if (!near(d,g,10)) continue
    if (d.type==='HATI') g.lives = Math.min(5,g.lives+1)
    else g.power = d.type
    flash(g,d.type)
    d.x = -20
    g.score += 500
    burst(g, g, 13, 0x54ffcf)
  }
  g.drops = g.drops.filter(d => d.x>-7)
}

export function advance(g, dt, dx=0, dy=0) {
  // Substeps keep fast-moving shots from passing through targets on slow terminals.
  while (dt>0 && g.mode==='play') {
    const slice = Math.min(dt,1/90)
    for (const e of g.effects) e.age += slice
    g.effects = g.effects.filter(e => e.age<0.45)
    step(g,slice,dx,dy)
    dt -= slice
  }
}

export const W = 192, H = 108
const clamp = (n, min, max) => Math.max(min, Math.min(max, n))
const near = (a, b, r) => (a.x-b.x)**2 + (a.y-b.y)**2 < r*r

// One campaign, three routes. Each route has its own sky, formations and boss.
export const levels = [
  { name:'BALI / LOMBOK', area:['AGUNG','SELAT','MATARAM'], boss:'pari', bossName:'PARI HITAM', bossHP:90,
    intro:'SELAT 99, lepas landas. Jaga langit Bali.',
    warning:'Pari Hitam di depan! Terus bergerak.',
    route:[ [54,'line','KIPAS'], [26,'dive'], [78,'vee'], [52,'guard','ARUS'],
      [21,'dive'], [76,'line','HATI'], [35,'guard','KIPAS'], [52,'vee'],
      [80,'dive','ARUS'], [42,'guard'], [62,'vee','HATI'], [25,'dive','KIPAS'] ] },
  { name:'ALAS / SUMBAWA', area:['SALEH','ALAS','BIMA'], boss:'naga', bossName:'NAGA ALAS', bossHP:100,
    intro:'Masuk rute Alas. Naga itu mengunci barisan.',
    warning:'Naga Alas mengunci! Siap menyambar.',
    route:[ [54,'swoop','KIPAS'], [30,'pincer'], [78,'line','ARUS'], [52,'splitter','HATI'],
      [24,'swoop'], [80,'swoop','ARUS'], [40,'guard'], [66,'pincer','KIPAS'], [52,'splitter'],
      [28,'swoop','HATI'], [76,'guard','ARUS'], [54,'splitter','KIPAS'], [34,'pincer'], [72,'swoop'] ] },
  { name:'KOMODO / FLORES', area:['SUMBAWA','KOMODO','FLORES'], boss:'kraken', bossName:'GURITA KOMODO', bossHP:96,
    intro:'Komodo sudah dekat. Gurita itu berlapis baja.',
    warning:'Inti gurita terbuka sebentar. Tembak saat terbuka!',
    route:[ [54,'orbiter','KIPAS'], [28,'dasher'], [78,'mine','ARUS'], [52,'splitter','HATI'],
      [22,'dasher'], [82,'orbiter','ARUS'], [40,'mine'], [64,'dasher','KIPAS'], [52,'splitter'],
      [26,'orbiter','HATI'], [78,'dasher','ARUS'], [54,'pincer','KIPAS'], [34,'mine'], [70,'splitter'],
      [46,'dasher'], [58,'orbiter'] ] }
]

const counts = { line:5, dive:5, vee:5, guard:3, swoop:4, pincer:4, splitter:3, orbiter:4, dasher:3, mine:4 }
const toughness = { line:2, dive:2, vee:2, swoop:2, pincer:3, splitter:5, orbiter:4, dasher:4, mine:3 }

export function flight(level=0, score=0) {
  return { x: 32, y: 54, bank: 0, lives: 4, score, base: score, combo: 0, chainTime: 0,
    mode: 'play', time: 0, level, wave: 0, next: 1.4, fire: 0, invincible: 0,
    power: 'NADI', energy: 100, pulse: 0, label: '', notice: 0, intro: 2,
    radio: { text: levels[level].intro, t: 9, mood: 'info', seen: {} },
    foes: [], shots: [], orbs: [], drops: [], effects: [] }
}

// Operator radio: one short line at a time, once per event in each attempt.
function say(g, key, text, mood='info') {
  if (g.radio.seen[key]) return
  // A fresh line keeps the panel until it has been readable; danger and win cut in.
  if (g.radio.t > 4.5 && mood === 'info') return
  g.radio.seen[key] = true
  g.radio.text = text
  g.radio.t = 7
  g.radio.mood = mood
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

function boss(g, L) {
  g.foes.push({ x:218, y:54, age:0, hp:L.bossHP, maxhp:L.bossHP, boss:true, kind:L.boss,
    fire:2, volley:0, state:'sway', t:3, armored:false, window:2.4 })
  g.next = Infinity
  say(g, 'boss', L.warning, 'danger')
}

function convoy(g) {
  const L = levels[g.level]
  if (g.wave === L.route.length) return boss(g, L)
  const [y, type, cargo] = L.route[g.wave++]
  const n = counts[type]
  for (let i=0; i<n; i++) {
    const heavy = type === 'guard' && i === 1
    let x = W+7, fy = y
    if (type === 'vee') { x = W+7+Math.abs(i-2)*13; fy = y+(i-2)*10 }
    else if (type === 'guard') fy = y+(i-1)*17
    else if (type === 'pincer') { x = W+7+(i%2)*18; fy = y+(i<2 ? -16 : 16) }
    else if (type === 'dasher') { x = W+7+i*26; fy = y+(i-1)*14 }
    else if (type === 'splitter') x = W+7+i*24
    else x = W+7+i*14
    g.foes.push({ x, y: fy, base: fy, aim: y, age: 0, type, kind: type, slot: i,
      hp: heavy ? 7 : toughness[type], heavy, fire: 0.9+i*0.2,
      cargo: i === Math.floor(n/2) ? cargo : null })
  }
  // The first two formations let the player settle; later ones press harder.
  g.next = g.wave === L.route.length ? 5.5 : Math.max(2.4, 4.6 - g.wave*0.18)
}

function orb(g, f, angle, speed) {
  g.orbs.push({ x: f.x, y: f.y, vx: Math.cos(angle)*speed, vy: Math.sin(angle)*speed })
}

const moves = {
  line(g, f, dt) {
    f.x -= dt*36
    f.y = f.base - 0.8*Math.max(0, f.x-146) + 2*Math.sin(f.age*2)
  },
  // Dives across the player's line, then climbs out.
  dive(g, f, dt) {
    f.x -= dt*47
    f.y = f.base + (54-f.base)*(1-Math.cos(f.age*1.6))
  },
  vee(g, f, dt) {
    f.x -= dt*36
    f.y = f.base + Math.sin(f.age*2)*10
  },
  // Only the heavy escort shoots.
  guard(g, f, dt) {
    f.x -= dt*27
    f.y = f.base + Math.sin(f.age*2)*10
    if (f.heavy && f.fire<=0 && f.x<W-6 && f.x>g.x+14) {
      orb(g, f, Math.atan2(g.y-f.y, g.x-f.x), 37)
      f.fire = 1.25
    }
  },
  // Fast wasp that weaves and fires twice on the way past.
  swoop(g, f, dt) {
    f.x -= dt*58
    f.y = f.base + 24*Math.sin(f.age*2.4)
    if (f.fire<=0 && f.x<W-8 && f.x>g.x+10) {
      orb(g, f, Math.atan2(g.y-f.y, g.x-f.x), 46)
      f.fire = 0.9
    }
  },
  // Two rows pinch toward the middle and stay there. Contact danger, no shots.
  pincer(g, f, dt) {
    f.x -= dt*30
    f.y = f.aim + (f.base-f.aim)*Math.max(0, 1-f.age*0.55) + 6*Math.sin(f.age*4)
  },
  // Carrier: slow, no shots, breaks into two minis when destroyed.
  splitter(g, f, dt) {
    f.x -= dt*26
    f.y = f.base + Math.sin(f.age*1.7)*5
  },
  // Circles vertically, hard to line up, aims single shots.
  orbiter(g, f, dt) {
    f.x -= dt*19
    f.y = f.base + Math.sin(f.age*2.2)*26
    if (f.fire<=0 && f.x<W-8) {
      orb(g, f, Math.atan2(g.y-f.y, g.x-f.x), 34)
      f.fire = 1.7+f.slot*0.28
    }
  },
  // Winds up almost still, then charges straight across the screen.
  dasher(g, f, dt) {
    f.x -= dt*(f.age<1.1 ? 14 : f.age<2.1 ? 152 : 30)
    f.y = f.base + Math.sin(f.age*1.4)*2
  },
  // Slow drifter that lays a curtain of falling shots.
  mine(g, f, dt) {
    f.x -= dt*13
    f.y = f.base + Math.sin(f.age)*4
    if (f.fire<=0 && f.x<W-6) {
      g.orbs.push({ x:f.x, y:f.y, vx:-10, vy:24 })
      f.fire = 1.15+f.slot*0.22
    }
  }
}

const bosses = {
  // Pari Hitam: swaying fan volleys, aimed shot every third volley.
  pari(g, f, dt) {
    f.x = Math.max(153, f.x-40*dt)
    f.y = 54 + 29*Math.sin(f.age*1.25)
    if (f.fire <= 0) {
      const angry = f.hp <= f.maxhp/2
      const aimed = f.volley++ % 3 === 2
      const angle = aimed ? Math.atan2(g.y-f.y, g.x-f.x) : Math.PI + Math.sin(f.age*3)*0.25
      const n = aimed ? 1 : angry ? 5 : 3
      for (let i=-n; i<=n; i++) orb(g, f, angle + i*(aimed ? 0.13 : 0.23), aimed ? 66 : 42)
      f.fire = angry ? 0.79 : 1.17
    }
  },
  // Naga Alas: sways, locks the player's line, then lunges across that line.
  naga(g, f, dt) {
    f.t -= dt
    if (f.state === 'sway') {
      f.x += (150-f.x)*dt*3
      f.y = 54 + 26*Math.sin(f.age*1.1)
      if (f.fire <= 0) {
        for (let i=-1; i<=1; i++) orb(g, f, Math.PI + i*0.28 + Math.sin(f.age*2)*0.1, 40)
        f.fire = 1.5
      }
      if (f.t <= 0) { f.state = 'aim'; f.t = 1.1 }
    } else if (f.state === 'aim') {
      f.x += (172-f.x)*dt*2
      f.y += clamp(g.y-f.y, -46*dt, 46*dt)
      if (f.t <= 0) { f.state = 'lunge'; f.t = 0.5; f.volley = 0 }
    } else if (f.state === 'lunge') {
      f.x += (92-f.x)*dt*12
      f.y += clamp(g.y-f.y, -20*dt, 20*dt)
      if (f.volley < 3) { f.volley++; orb(g, f, Math.atan2(g.y-f.y, g.x-f.x), 58) }
      if (f.t <= 0) { f.state = 'return'; f.t = 1.4; f.fire = 0.8 }
    } else {
      f.x += (150-f.x)*dt*3
      f.y = 54 + 26*Math.sin(f.age*1.1)
      if (f.t <= 0) { f.state = 'sway'; f.t = 2.6 }
    }
  },
  // Gurita Komodo: a shielded core that opens to damage. Armored: spiral. Open: burst.
  kraken(g, f, dt) {
    f.x += (160-f.x)*dt*2.5
    f.y += (54 + 24*Math.sin(f.age*0.9) - f.y)*dt*3
    f.window -= dt
    if (f.window <= 0) { f.armored = !f.armored; f.window = f.armored ? 2.6 : 2.4 }
    if (f.fire <= 0) {
      if (f.armored) {
        const base = f.age*0.9
        for (let i=0; i<7; i++) orb(g, f, base + i*Math.PI*2/7, 36)
        f.fire = 1.15
      } else {
        for (let i=-1; i<=1; i++) orb(g, f, Math.atan2(g.y-f.y, g.x-f.x) + i*0.16, 54)
        f.fire = 0.62
      }
    }
  }
}

function moveFoe(g, f, dt) {
  f.age += dt
  f.hit = Math.max(0, (f.hit || 0)-dt)
  f.fire -= dt
  if (f.boss) bosses[f.kind](g, f, dt)
  else moves[f.type](g, f, dt)
}

function damage(g) {
  if (g.invincible > 0 || !g.lives) return
  g.lives--
  g.invincible = 1.65
  g.combo = 0
  burst(g, g, 14, 0xff5738)
  if (g.lives === 1) say(g, 'low', 'Nyawa kritis. Ambil Hati atau pakai EMP.', 'danger')
  if (!g.lives) g.mode = 'over'
}

function defeat(g, f) {
  g.combo = Math.min(9, g.combo+1)
  g.chainTime = 1.8
  g.score += f.boss ? 10000 : (f.heavy ? 300 : 100)*g.combo
  g.energy = Math.min(100, g.energy+8)
  if (g.energy >= 100 && g.lives > 1) say(g, 'emp', 'EMP penuh. Tekan Spasi saat terjepit.')
  burst(g, f, f.boss ? 36 : f.heavy ? 19 : 12, 0xff852b)
  if (f.cargo) g.drops.push({ x: f.x, y: f.y, type: f.cargo })
  if (f.kind === 'splitter') {
    for (const side of [-1,1]) {
      g.foes.push({ x:f.x, y:f.y+side*9, base:f.y+side*9, age:0, type:'dive', kind:'mini',
        hp:1, fire:Infinity, slot:0 })
    }
  }
  if (f.boss) {
    g.orbs = []
    g.mode = g.level === levels.length-1 ? 'won' : 'clear'
    say(g, 'clear', g.mode === 'won' ? 'Tiga rute aman. Misi tuntas, pilot.' : 'Rute aman. Lanjut ke rute berikutnya.', 'win')
  }
}

function step(g, dt, dx, dy) {
  g.time += dt
  g.next -= dt
  g.fire -= dt
  g.invincible -= dt
  g.pulse -= dt
  g.notice -= dt
  g.intro -= dt
  g.chainTime -= dt
  if (g.chainTime <= 0) g.combo = 0
  g.energy = Math.min(100, g.energy+dt*4)
  g.radio.t -= dt
  const distance = dt*76/Math.max(1, Math.hypot(dx,dy))
  g.x = clamp(g.x+dx*distance, 11, 132)
  g.y = clamp(g.y+dy*distance, 7, H-8)
  g.bank += (dy-g.bank)*dt*12
  if (g.next <= 0) convoy(g)
  if (g.fire <= 0) {
    const fan = g.power === 'KIPAS'
    for (const vy of fan ? [-45,0,45] : [0]) {
      g.shots.push({ x: g.x+7, y: g.y, vy, seek: g.power === 'ARUS' })
    }
    g.fire += fan ? 0.15 : g.power === 'ARUS' ? 0.105 : 0.115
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
      if (target) s.vy = clamp((target.y-s.y)*12, -110, 110)
    }
    s.x += dt*166
    s.y += dt*s.vy
    const f = g.foes.find(f => f.hp>0 && f.x<W-5 && near(s, f, f.boss ? 15 : f.heavy ? 8 : 5))
    if (!f) continue
    s.dead = true
    f.hit = 0.06
    if (f.armored) { burst(g, s, 4, 0x8fd8ff); continue }
    f.hp--
    burst(g, s, 4, 0xffe766)
    if (!f.hp) defeat(g, f)
  }
  g.foes = g.foes.filter(f => f.hp>0 && f.x>-12)
  g.shots = g.shots.filter(s => !s.dead && s.x<W && s.y>=0 && s.y<H)
  for (const o of g.orbs) {
    o.x += o.vx*dt
    o.y += o.vy*dt
    if (near(o, g, 3.6)) {
      damage(g)
      o.dead = true
    }
  }
  g.orbs = g.orbs.filter(o => !o.dead && o.x>0 && o.x<W && o.y>=0 && o.y<H)
  if (!g.lives) return
  for (const d of g.drops) {
    d.x -= 31*dt
    if (!near(d, g, 10)) continue
    if (d.type === 'HATI') g.lives = Math.min(5, g.lives+1)
    else g.power = d.type
    flash(g, d.type)
    d.x = -20
    g.score += 500
    burst(g, g, 13, 0x54ffcf)
  }
  g.drops = g.drops.filter(d => d.x>-7)
}

// Enter: start the campaign, the next route, the same route again, or a new run.
export function enter(g) {
  if (g.mode==='title') return flight()
  if (g.mode==='clear') return flight(g.level+1, g.score)
  if (g.mode==='over') return flight(g.level, g.base)
  if (g.mode==='won') return flight()
  return g
}

export function advance(g, dt, dx=0, dy=0) {
  // Substeps keep fast-moving shots from passing through targets on slow terminals.
  while (dt>0 && g.mode==='play') {
    const slice = Math.min(dt, 1/90)
    for (const e of g.effects) e.age += slice
    g.effects = g.effects.filter(e => e.age<0.45)
    step(g, slice, dx, dy)
    dt -= slice
  }
}

export const nose = 16
export const speed = g => Math.min(40, 16 + Math.floor(g.passed / 5) * 2)

function gate(x, lane, difficulty) {
  const storm = []
  const count = Math.min(4, 1 + Math.floor(difficulty / 6))
  while (storm.length < count) {
    const candidates = [0,1,2,3,4].filter(i => i !== lane && !storm.includes(i))
    storm.push(candidates[Math.floor(Math.random() * candidates.length)])
  }
  return { x, lane, storm }
}

export function flight() {
  return { lane: 2, lives: 3, score: 0, chain: 0, passed: 0, distance: 0,
    charge: 3, roll: 0, flash: 0, message: '', gates: [gate(48, 2, 0), gate(75, 1, 1)] }
}

export function steer(g, delta) {
  g.lane = Math.max(0, Math.min(4, g.lane + delta))
}

export function roll(g) {
  if (g.charge === 3 && !g.roll) {
    g.charge = 0
    g.roll = 0.48
  }
}

// Only the nose scores a crossing; the wings are decorative.
export function advance(g, dt) {
  if (!g.lives) return
  const velocity = speed(g)
  const dx = velocity * dt
  g.distance += dx
  g.flash = Math.max(0, g.flash - dt)
  for (const target of g.gates) {
    const before = target.x
    target.x -= dx
    if (before <= nose || target.x > nose) continue
    g.passed++
    g.flash = 0.42
    if (g.lane === target.lane) {
      g.chain = Math.min(9, g.chain + 1)
      g.score += 100 * g.chain
      g.charge = Math.min(3, g.charge + 1)
      g.message = `+${100 * g.chain}`
    } else if (target.storm.includes(g.lane) && g.roll > (before - nose) / velocity) {
      g.message = 'LOLOS'
    } else {
      g.chain = 0
      g.message = 'LEWAT'
      if (target.storm.includes(g.lane)) {
        g.lives--
        g.message = 'HIT!'
      }
    }
  }
  g.roll = Math.max(0, g.roll - dt)
  if (g.gates[0].x < -3) g.gates.shift()
  const last = g.gates.at(-1)
  if (last.x < 72) {
    const lanes = [0,1,2,3,4].filter(i => i !== last.lane && Math.abs(last.lane-i) <= 2)
    g.gates.push(gate(last.x + 27, lanes[Math.floor(Math.random()*lanes.length)], g.passed + 2))
  }
}

import { runApp, matchesShortcut, text, paint } from 'tui'
import { readFileSync, mkdirSync, writeFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { join } from 'node:path'
import { flight, advance, steer, roll, speed, nose } from './flight.js'

if (!process.stdin.isTTY || !process.stdout.isTTY) {
  console.error('Jalankan di terminal interaktif (minimal 72 x 22).')
  process.exit(1)
}
const dir = join(process.env.XDG_STATE_HOME || join(homedir(), '.local', 'state'), 'selat-99')
const record = join(dir, 'best')
let best = 0, saved = true
try {
  const value = Number(readFileSync(record, 'utf8'))
  if (Number.isSafeInteger(value) && value > 0) best = value
} catch (e) { saved = e.code === 'ENOENT' }
function save() {
  if (g.score <= best) return
  best = g.score
  try {
    mkdirSync(dir, { recursive: true })
    writeFileSync(record, String(best))
    saved = true
  } catch { saved = false }
}

const ink = '#0b1024', paper = '#fff4df', gold = '#ffd559', red = '#ff586e', mint = '#60ffdb'
const sky = ['#131b40','#191f48','#231f4e','#312553','#42295b','#562d60','#69345f','#81395e','#9b4361','#b95161','#d7605b','#ec765c','#ff995f','#ffc078','#ff925c','#8f4760','#442c51','#241e40']
let g = flight(), mode = 'title', small = false, last = performance.now()
const row = lane => 3 + lane * 3
const digits = value => String(value).padStart(6, '0')

function view(frame) {
  const { columns, rows } = frame.rect
  const ox = Math.floor((columns-72)/2), oy = Math.floor((rows-22)/2)
  const now = performance.now(), dt = Math.min(0.08, (now-last)/1000)
  last = now
  paint(frame, frame.rect, { bg: ink })
  small = ox < 0 || oy < 0
  if (small) {
    if (mode === 'play') mode = 'pause'
    text(frame, 0, 0, 'Perbesar ke 72 x 22  /  Q keluar', { fg: paper, bg: ink })
    return
  }
  if (mode === 'play') {
    advance(g, dt)
    if (!g.lives) { mode = 'over'; save() }
  }
  function put(x, y, str, fg = paper, bg = sky[y-2] || ink, bold = false) {
    if (x < 0) { str = str.slice(-x); x = 0 }
    if (x < 72) text(frame, ox+x, oy+y, str.slice(0,72-x), { fg, bg, bold })
  }
  function center(y, str, color = paper, bg = ink) {
    put(Math.floor((72-str.length)/2), y, str, color, bg, true)
  }
  const travel = mode === 'title' ? now / 85 : g.distance
  for (let y=2; y<20; y++) put(0,y,' '.repeat(72))
  for (let i=0; i<26; i++) {
    const x = ((i*37 - Math.floor(travel/7))%72+72)%72
    put(x,2+i%7,i%6 ? '·' : '+','#9678aa')
  }
  // A striped sun and two shorelines drift at different speeds.
  const sun = [4,7,9,10,10,9,7,4]
  sun.forEach((r,i) => put(59-r,7+i,(i<4 ? '█' : '▀').repeat(2*r),i<4 ? '#ffda83' : '#ffac63'))
  for (let x=0; x<72; x++) {
    const a = x + Math.floor(travel/6), b = x + Math.floor(travel/2)
    const ridge = Math.round(2 + Math.sin(a/6) + Math.sin(a/2.7))
    for (let y=16-ridge; y<=16; y++) put(x,y,'█','#493059')
    const coast = Math.round(1.5 + Math.sin(b/5) + Math.cos(b/3))
    for (let y=17-coast; y<=17; y++) put(x,y,'█','#241e40')
    if (b%13 < 3) put(x,18+b%2,'─','#955075')
  }
  put(1,0,'SELAT / 99',mint,ink,true)
  put(15,0,`SKOR ${digits(g.score)}   x${g.chain}`,gold)
  put(37,0,`REKOR${saved?' ':'*'}${digits(Math.max(best,g.score))}`)
  put(55,0,'NYAWA '+ '◆ '.repeat(g.lives),red)
  put(0,1,'─'.repeat(72),'#393755')
  put(0,20,'─'.repeat(72),'#393755')
  if (mode === 'title') {
    const logo = [
      '█████ █████ █     █████ █████   █████ █████',
      '█     █     █     █   █   █     █   █ █   █',
      '█████ ████  █     █████   █     █████ █████',
      '    █ █     █     █   █   █         █     █',
      '█████ █████ █████ █   █   █     █████ █████']
    logo.forEach((line,i)=>put(4,4+i,line,i<3 ? paper : gold))
    put(7,10,'PENERBANGAN SENJA   /   BALI — LOMBOK',mint,ink)
    center(17,'  ENTER   LEPAS LANDAS  ',ink,gold)
    center(21,'W/S  naik turun    (o)  kejar cincin    [X]  hindari badai    Q  keluar')
  } else {
    for (let lane=0; lane<5; lane++) {
      const y = row(lane)
      put(1,y,String(5-lane),g.lane===lane ? mint : paper,ink)
      if (g.lane===lane) for (let x=18; x<72; x+=4) put(x,y,'·',paper)
    }
    for (const t of g.gates) {
      const x = Math.ceil(t.x)-2
      if (t.x <= nose) continue
      for (const lane of t.storm) put(x,row(lane),'[ X ]',paper,'#aa183f',true)
      put(x,row(t.lane),'( o )',ink,gold,true)
    }
    put(2,21,`ROLL ${'■'.repeat(g.charge)}${'·'.repeat(3-g.charge)}`,g.charge===3 ? mint : paper)
    put(14,21,`SPD ${speed(g)}    W/S terbang   SPACE roll   P jeda   Q keluar`)
  }
  const y = mode==='title' ? 13 : row(g.lane)
  const color = g.roll ? mint : g.flash && g.message==='HIT!' ? red : paper
  if (!g.roll) {
    put(7,y-1,'▟   ▀▄',color)
    put(11,y+1,'▗▀',color)
  }
  put(3,y,Math.floor(travel)%2 ? '╶──≋' : ' ─═≋',gold)
  put(7,y,g.roll ? '━━━◈━━━━━▶' : '▀██████▔▔▶',color,ink,true)
  if (g.flash) put(18,y-1,g.message,g.message==='HIT!' ? red : mint,ink,true)
  if (mode === 'pause' || mode === 'over') {
    for (let i=7;i<=13;i++) put(14,i,' '.repeat(44),paper,ink)
    center(8,mode==='pause' ? 'J E D A' : 'PENERBANGAN BERAKHIR',gold)
    center(10,`SKOR ${digits(g.score)}   /   ${g.passed} GERBANG`)
    center(12,mode==='pause' ? 'P  lanjut     Q  keluar' : 'ENTER  ulang     Q  keluar',mint)
  }
}

runApp({ fps: 30, view, keys(key) {
  const is = name => matchesShortcut(key,name)
  if (is('q') || is('ctrl+c')) { save(); process.exit(0) }
  if (small) return false
  if (is('enter') && (mode==='title' || mode==='over')) {
    g = flight(); mode = 'play'
  } else if (is('p') && (mode==='play' || mode==='pause')) {
    mode = mode==='play' ? 'pause' : 'play'
  } else if (mode==='play') {
    if (is('up') || is('w')) steer(g,-1)
    if (is('down') || is('s')) steer(g,1)
    if (is('space')) roll(g)
  }
  return false
} })

#!/usr/bin/env node
import { createImage, drawImage, matchesShortcut, paint, runApp, text, updateImage } from 'tui'
import { readFileSync, mkdirSync, writeFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { join } from 'node:path'
import { advance, bossHP, flight, H, pulse, W } from './flight.js'
import { render } from './art.js'

if (!process.stdin.isTTY || !process.stdout.isTTY) {
  console.error('Jalankan di terminal interaktif (minimal 72 x 24).')
  process.exit(1)
}
const dir = join(process.env.XDG_STATE_HOME || join(homedir(), '.local', 'state'), 'selat-99')
const record = join(dir, 'best-arcade')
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

const ink = '#090d20', paper = '#fff4df', gold = '#ffd559', red = '#ff586e', mint = '#60ffdb'
const rgba = new Uint8Array(W*H*4).fill(255)
const image = createImage(rgba,W,H)
let g = flight(), small = false
g.mode = 'title'
const digits = n => String(n).padStart(7,'0')
function view(frame) {
  const { columns, rows } = frame.rect
  paint(frame,frame.rect,{ bg:ink })
  small = columns<72 || rows<24
  if (small) {
    if (g.mode==='play') g.mode = 'pause'
    text(frame,0,0,'Perbesar ke 72 x 24  /  Q keluar',{ fg:paper, bg:ink })
    return
  }
  const width = Math.min(256,columns,Math.floor((rows-3)*2*W/H))
  const height = Math.round(width*H/(2*W))
  const x = Math.floor((columns-width)/2), y = Math.floor((rows-height-3)/2)
  const held = (a,b) => frame.held(a) || frame.held(b)
  if (g.mode==='play') {
    advance(g,Math.min(0.09,frame.delta/1000),held('d','right')-held('a','left'),held('s','down')-held('w','up'))
    if (g.mode!=='play') save()
  } else if (g.mode==='title') g.time = frame.time/1000

  const pixels = render(g)
  for (let i=0; i<pixels.length; i++) {
    const color = pixels[i]
    rgba[4*i] = color>>16
    rgba[4*i+1] = color>>8
    rgba[4*i+2] = color
  }
  updateImage(image)
  drawImage(frame,{x,y:y+2,columns:width,rows:height},image)
  const put = (col,row,s,fg=paper,bg=ink) => text(frame,x+col,y+row,s,{fg,bg,bold:true})
  const center = (row,s,fg,bg) => put(Math.floor((width-s.length)/2),row,s,fg,bg)
  const footer = height+2
  put(1,0,digits(g.score))
  put(10,0,'♥ '.repeat(g.lives),red)
  if (g.combo>1) put(21,0,`x${g.combo}`,gold)
  center(0,`TOP${saved?' ':'*'}${digits(Math.max(best,g.score))}`)
  const energy = Math.floor(g.energy/10)
  put(width-24,0,'EMP '+ '▰'.repeat(energy)+'·'.repeat(10-energy),g.energy>=100 ? mint : '#7b9bf2')
  put(width-6,0,g.power,gold)
  const boss = g.foes.find(f=>f.boss)
  if (boss) {
    const n = Math.ceil(boss.hp/bossHP*36)
    center(1,'PARI HITAM  '+'━'.repeat(n)+'·'.repeat(36-n),red)
  } else if (g.mode!=='title') {
    const area = g.time<16 ? '01  AGUNG' : g.time<37 ? '02  SELAT' : '03  MATARAM'
    put(1,1,area,mint)
    if (g.notice>0) center(1,`+ ${g.label} +`,gold)
    put(width-14,1,`FORMASI ${String(g.wave).padStart(2,'0')}/12`)
  }
  if (g.mode==='title') {
    center(1,'B A L I    /    L O M B O K',mint)
    center(height-2,'  ENTER   LEPAS LANDAS  ',ink,gold)
    center(footer,'WASD / PANAH  gerak    TEMBAK otomatis    SPACE  EMP    Q  keluar')
  } else {
    center(footer,'WASD / PANAH  gerak     SPACE  EMP     P  jeda     Q  keluar')
    if (g.mode!=='play') {
      const row = Math.floor(height/2)+2
      const paused = g.mode==='pause'
      for (let i=-2;i<=2;i++) center(row+i,' '.repeat(44))
      center(row-1,paused ? 'J E D A' : g.mode==='won' ? 'LOMBOK  /  MISI BERHASIL' : 'PENERBANGAN BERAKHIR',gold)
      center(row+1,paused ? 'P  lanjut     Q  keluar' : `SKOR ${digits(g.score)}     ENTER  ulang`,mint)
    }
  }
}

runApp({ fps:30, heldKeys:true, view, keys(key) {
  const is = name => matchesShortcut(key,name)
  if (is('q') || is('ctrl+c')) { save(); process.exit(0) }
  if (small) return false
  if (is('enter') && ['title','over','won'].includes(g.mode)) g = flight()
  else if (is('p') && (g.mode==='play' || g.mode==='pause')) g.mode = g.mode==='play' ? 'pause' : 'play'
  else if (is('space')) pulse(g)
  return false
} })

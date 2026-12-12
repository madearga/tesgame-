#!/usr/bin/env node
import { createImage, drawImage, matchesShortcut, paint, runApp, text, updateImage } from 'tui'
import { readFileSync, mkdirSync, writeFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { join } from 'node:path'
import { advance, enter, flight, levels, pulse, H, W } from './flight.js'
import { FACE_H, FACE_W, portrait, render } from './art.js'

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
const faceRGBA = new Uint8Array(FACE_W*FACE_H*4).fill(255)
const faceImage = createImage(faceRGBA,FACE_W,FACE_H)
// An optional route number starts the campaign there: `selat 2` for debugging.
const start = Math.min(levels.length-1, Math.max(0, (Number(process.argv[2]) || 1) - 1))
let g = flight(start), small = false
if (!start) g.mode = 'title'
const digits = n => String(n).padStart(7,'0')
function wrap(s, n) {
  const lines = ['']
  for (const word of s.split(' ')) {
    const line = lines[lines.length-1]
    if (line && line.length + word.length + 1 > n) lines.push(word)
    else lines[lines.length-1] = line ? line+' '+word : word
  }
  return lines.slice(0,2)
}
function view(frame) {
  const { columns, rows } = frame.rect
  paint(frame,frame.rect,{ bg:ink })
  small = columns<72 || rows<24
  if (small) {
    if (g.mode==='play') g.mode = 'pause'
    text(frame,0,0,'Perbesar ke 72 x 24  /  Q keluar',{ fg:paper, bg:ink })
    return
  }
  const panelRows = rows>=28 ? 5 : 0
  const width = Math.min(256,columns,Math.floor((rows-3-panelRows)*2*W/H))
  const height = Math.round(width*H/(2*W))
  const x = Math.floor((columns-width)/2), y = Math.floor((rows-height-3-panelRows)/2)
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
  const footer = height+2+panelRows
  const L = levels[g.level]
  put(1,0,digits(g.score))
  put(10,0,'♥ '.repeat(g.lives),red)
  if (g.combo>1) put(21,0,`x${g.combo}`,gold)
  center(0,`TOP${saved?' ':'*'}${digits(Math.max(best,g.score))}`)
  const energy = Math.floor(g.energy/10)
  put(width-24,0,'EMP '+ '▰'.repeat(energy)+'·'.repeat(10-energy),g.energy>=100 ? mint : '#7b9bf2')
  put(width-6,0,g.power,gold)
  const boss = g.foes.find(f=>f.boss)
  if (boss) {
    const n = Math.ceil(boss.hp/boss.maxhp*36)
    put(1,1,`LV ${g.level+1}/3`,mint)
    center(1,`${L.bossName}  `+'━'.repeat(n)+'·'.repeat(36-n),red)
  } else if (g.mode!=='title') {
    const area = L.area[Math.min(2,Math.floor(g.wave/(L.route.length+1)*3))]
    put(1,1,`LV ${g.level+1}/3  ${L.name}`,mint)
    if (g.notice>0) center(1,`+ ${g.label} +`,gold)
    put(width-20,1,`${area}  ${String(g.wave).padStart(2,'0')}/${L.route.length}`,mint)
  }

  // Radio panel: operator portrait, callsign, signal and one short line.
  const active = g.radio.t>0
  const tint = g.radio.mood==='danger' ? red : g.radio.mood==='win' ? gold : mint
  if (panelRows) {
    const top = height+2
    paint(frame,{x,y:y+top,columns:width,rows:panelRows},{bg:'#0c1330'})
    put(0,top,'━'.repeat(width),'#243a78')
    put(2,top+1,'RANTAU',tint)
    put(8,top+1,' · RADIO SELAT','#7b9bf2')
    put(width-18,top+1,active ? '▮▮▮▯' : '▮▮▮▮',active ? tint : '#35507f')
    put(width-14,top+1,'│','#243a78')
    paint(frame,{x:x+width-13,y:y+top+1,columns:12,rows:4},{bg:'#16204a'})
    const talk = active && Math.floor(g.time*4)%2===0
    const face = portrait(g.time,talk)
    for (let i=0; i<face.length; i++) {
      const color = face[i]
      faceRGBA[4*i] = color>>16
      faceRGBA[4*i+1] = color>>8
      faceRGBA[4*i+2] = color
    }
    updateImage(faceImage)
    drawImage(frame,{x:x+width-13,y:y+top+1,columns:11,rows:4},faceImage)
    const lines = active ? wrap(g.radio.text,width-20) : ['RADIO SIAP. MENUNGGU KONTAK.']
    put(2,top+2,lines[0],active ? paper : '#5f7cb8')
    if (lines[1]) put(2,top+3,lines[1],active ? paper : '#5f7cb8')
    put(2,top+4,active ? 'SALURAN TERBUKA' : 'STANDBY','#35507f')
  }

  if (g.mode==='title') {
    center(1,'3 RUTE  ·  BALI / SUMBAWA / KOMODO',mint)
    center(height-2,'  ENTER   LEPAS LANDAS  ',ink,gold)
    if (!panelRows) center(footer,'WASD gerak   TEMBAK otomatis   SPACE EMP   Q keluar')
  } else {
    if (!panelRows) center(footer,active ? `RANTAU: ${g.radio.text}` : 'WASD gerak   SPACE EMP   P jeda   Q keluar',active ? paper : '#5f7cb8')
    if (g.mode==='play' && g.intro>0) {
      const row = Math.floor(height/2)
      for (let i=-1;i<=1;i++) center(row+i,' '.repeat(44))
      center(row-1,`RUTE ${g.level+1} / ${levels.length}   ${L.name}`,gold)
      center(row+1,`BOS  ${L.bossName}`,red)
    }
    if (g.mode!=='play') {
      const row = Math.floor(height/2)+2
      for (let i=-2;i<=2;i++) center(row+i,' '.repeat(44))
      if (g.mode==='pause') {
        center(row-1,'J E D A',gold)
        center(row+1,'P  lanjut     Q  keluar',mint)
      } else if (g.mode==='clear') {
        center(row-1,`RUTE ${g.level+1} SELESAI`,gold)
        center(row+1,`SKOR ${digits(g.score)}`,paper)
        center(row+2,`ENTER  RUTE ${g.level+2}: ${levels[g.level+1].name}`,mint)
      } else if (g.mode==='won') {
        center(row-1,'TIGA RUTE SELESAI',gold)
        center(row+1,`SKOR ${digits(g.score)}`,paper)
        center(row+2,'ENTER  MULAI DARI BALI',mint)
      } else {
        center(row-1,`RUTE ${g.level+1} GAGAL`,red)
        center(row+1,`SKOR ${digits(g.score)}  ·  ULANG DARI ${digits(g.base)}`,paper)
        center(row+2,`ENTER  ULANG RUTE ${g.level+1}: ${L.name}`,mint)
      }
    }
  }
}

runApp({ fps:30, heldKeys:true, view, keys(key) {
  const is = name => matchesShortcut(key,name)
  if (is('q') || is('ctrl+c')) { save(); process.exit(0) }
  if (small) return false
  if (is('enter')) g = enter(g)
  else if (is('p') && (g.mode==='play' || g.mode==='pause')) g.mode = g.mode==='play' ? 'pause' : 'play'
  else if (is('space')) pulse(g)
  return false
} })

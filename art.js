import { createCanvas } from 'tui'
import { W, H } from './flight.js'

const c = createCanvas()
c.resize(W,H/2)
const { set, rect, circle, line } = c
const white = 0xfffce8, cyan = 0x49faff, ink = 0x080e29, rose = 0xff264e
const palettes = [
  [0x293f83,0x6cb6d6,0xffdcad,0xfff4c7,0x4c779a,0x295879,0x1d8192,0x10375a,0xa0e3cb],
  [0x352150,0xc45271,0xffab62,0xffe583,0x894462,0x4b3159,0x843952,0x281d41,0xff9758],
  [0x100f34,0x44326a,0xe75c87,0xfde5ae,0x46316b,0x241c4d,0x412864,0x100f31,0x66e0ec]
]
function mix(a,b,t) {
  const part = n => Math.round(((a>>n)&255)*(1-t)+((b>>n)&255)*t)
  return (part(16)<<16) | (part(8)<<8) | part(0)
}
function hash(i) {
  const n = Math.imul(i ^ 1637, 0x45d9f3b)
  return (Math.imul(n ^ (n>>>16),0x45d9f3b)>>>0) / 4294967296
}

// Route 1: Bali-Lombok. Volcano coast, harbour lights, and the sky changing colour.
function horizon(time, title) {
  const t = title ? time+15 : time
  const phase = title ? 1 : Math.min(2,Math.max(0,(t-12)/6),1+Math.max(0,(t-34)/6))
  const base = Math.min(1,Math.floor(phase))
  const [top,mid,low,sun,far,near,sea,dark,light] = palettes[base].map((color,i)=>mix(color,palettes[base+1][i],phase-base))
  for (let y=0; y<79; y++) rect(0,y,W,1,y<44 ? mix(top,mid,y/44) : mix(mid,low,(y-44)/35))
  if (phase>1) for (let i=1;i<85;i++) set(hash(i)*W,hash(i+500)*43,mix(top,white,(phase-1)*hash(i+234)))
  const sx = Math.floor(151-0.38*t%66), sy = Math.floor(35+Math.min(phase,1)*13-Math.max(0,phase-1)*24)
  for (let y=-25;y<=25;y++) for (let x=-25;x<=25;x++) {
    const r = Math.hypot(x,y)
    if (r>25) continue
    const k = r<=13 && (y<3 || y%4!==0) ? 1 : 0.4*(1-r/25)
    set(sx+x,sy+y,mix(c.get(sx+x,sy+y),sun,k))
  }
  // The cloud banks move more slowly than the coast.
  for (let i=0;i<6;i++) {
    const x = (i*48+288-Math.floor(t*2.8)%288)%288-40
    const y = 38+Math.floor(hash(i+4)*31)
    for (let j=0;j<9;j++) {
      const r = Math.floor(4+hash(i*19+j)*11)
      const cx = x+j*5, cy = y-Math.floor(r/2)
      for (let k=-r;k<3;k++) {
        const span = Math.floor(Math.sqrt(r*r-k*k))
        const color = k<-r+2 ? mix(mid,sun,0.47) : mix(mid,low,0.22+0.18*k/r)
        rect(cx-span,cy+k,2*span,1,color)
      }
    }
  }
  // Wind streaks, then the lit and shaded sides of the volcano.
  for (let i=1;i<44;i++) {
    const x = Math.floor((hash(i)*260+260-(t*3)%260)%260)-40, y = 7+Math.floor(hash(i+61)*53)
    rect(x,y,5+hash(i+93)*28,1,mix(c.get(Math.max(0,x),y),sun,0.18))
  }
  for (let x=0;x<W;x++) {
    const a = x+Math.floor(t*2), b = x+Math.floor(t*5)
    const d = (a+51)%224-112
    const h = 67+Math.sin(a/13)*3-Math.max(0,33-Math.abs(d)*0.67)+hash(a)*2
    for (let y=Math.floor(h);y<80;y++) {
      const ridge = d-0.68*(y-34)+Math.sin(y/3)
      const lit = d>0 && (ridge>2 || ridge%9>-2)
      set(x,y,lit ? mix(far,low,0.25) : far)
    }
    const ridge = 73+4*Math.sin(b/14)+2*Math.sin(b/4)+hash(b)*3
    rect(x,ridge,1,80-ridge,near)
  }
  for (let y=79; y<H; y++) {
    const color = mix(sea,dark,(y-79)/30)
    rect(0,y,W,1,color)
    for (let j=1;j<12;j++) {
      const i = y*13+j, x = (hash(i)*210+210-Math.floor(t*(y-74)*0.65)%210)%210
      rect(x,y,1+hash(i+312)*9,1,mix(color,light,0.12+hash(i+5)*0.22))
    }
    rect(sx-9+hash(y+Math.floor(t*4))*11,y,hash(y)*14,1,mix(color,sun,0.67))
  }
  // Harbour lights on the far shore, close cranes and towers passing below.
  for (let i=0;i<35;i++) {
    const x = i*7-Math.floor(t*6)%245
    const left = x < -10 ? x+245 : x
    const h = Math.floor((7+17*Math.min(1,phase))*hash(i+8))+2
    rect(left,80-h,6,h,dark)
    rect(left,80-h,1,h,near)
    for (let j=2;j<h;j+=3) if (hash(i*30+j)>0.4) rect(left+2,80-h+j,2,1,light)
    if (i%4===1) line(left+3,80-h,left+3,75-h,dark)
  }
  for (let i=0;i<4;i++) {
    const x = (i*73+292-Math.floor(t*22)%292)%292-24, y = 91+Math.floor(9*hash(i+4))
    rect(x,y,17,20,ink)
    rect(x+3,y-3,10,3,ink)
    line(x+5,y-3,x+5,y-14,ink)
    set(x+5,y-14,rose)
    for (let j=y+2;j<108;j+=4) rect(x+2,j,13,1,j===y+2 ? light : near)
  }
}

// Route 2: Alas / Sumbawa. Dry hills, grass fires and palms on a hot dusk.
const dry = [0x2a1b3d,0x7a3348,0xff9a5c,0xffd98a,0x9a4a3c,0x55253c,0x8a3b2f,0x1c1226,0xffb36b]
function savanna(t) {
  const [top,mid,low,sun,far,near,sea,dark,light] = dry
  for (let y=0;y<80;y++) rect(0,y,W,1, y<38 ? mix(top,mid,y/38) : mix(mid,low,(y-38)/42))
  const sx = 134, sy = 42
  for (let y=-21;y<=21;y++) for (let x=-21;x<=21;x++) {
    const r = Math.hypot(x,y)
    if (r>21) continue
    if (y>1 && y%5===0) continue
    set(sx+x,sy+y,mix(c.get(sx+x,sy+y),sun,0.92*(1-r/23)))
  }
  // Haze bands over the hills.
  for (let i=0;i<5;i++) {
    const y = 31+i*7+Math.sin(t*0.4+i)*2
    rect(0,y,W,2,mix(c.get(0,y),mid,0.16))
  }
  for (let x=0;x<W;x++) {
    const h = 60+Math.sin((x+t*1.5)/22)*6+Math.sin((x+t*2.5)/9)*2
    for (let y=Math.floor(h);y<80;y++) set(x,y,far)
  }
  // Near ridge with grass-fire embers.
  for (let x=0;x<W;x++) {
    const h = 70+Math.sin((x-t*3)/16)*5+Math.sin((x+t*2)/7)*2
    for (let y=Math.floor(h);y<80;y++) set(x,y,near)
    if (hash(x*3+Math.floor(t*3))>0.87) { set(x,Math.floor(h)-1,light); set(x,Math.floor(h)-2,0xff7a2f) }
  }
  // Palms on the shoreline.
  for (let i=0;i<7;i++) {
    const x = ((i*41+W-t*10)%(W+60)+W+60)%(W+60)-30
    const y = 72+hash(i)*4
    line(x,y,x,y-13,dark)
    line(x,y-13,x-5,y-17,dark)
    line(x,y-13,x+5,y-17,dark)
    for (let j=-5;j<5;j++) set(x+j,y-17-Math.floor(j*j/3),j%2 ? near : dark)
  }
  for (let y=80;y<H;y++) {
    const color = mix(sea,dark,(y-80)/28)
    rect(0,y,W,1,color)
    for (let j=0;j<8;j++) {
      const i = y*17+j, x = (hash(i)*W+W-t*(8+(y-80))*0.8)%W
      rect(x,y,2+hash(i+7)*8,1,mix(color,light,0.3))
    }
    rect(sx-8+hash(y+Math.floor(t*5))*10,y,hash(y)*16,1,mix(color,sun,0.5))
  }
  // Grass tufts passing in the foreground.
  for (let i=0;i<44;i++) {
    const x = ((i*23-t*26)%(W+20)+W+20)%(W+20)-10
    const y = 96+Math.floor(hash(i)*11)
    rect(x,y,1,3,dark)
    set(x-1,y-1,near)
    set(x+1,y-1,near)
  }
}

// Route 3: Komodo / Flores. Night storm over jagged islands.
const storm = [0x0a0c24,0x1b2450,0x3a4a86,0xd8e6ff,0x18204a,0x0c1030,0x111a3a,0x070a18,0x9fe8ff]
function stormSky(t) {
  const [top,mid,low,sun,far,near,sea,dark,light] = storm
  const phase = t%5.3
  const flash = phase>5.1 ? (phase-5.1)/0.2 : 0
  for (let y=0;y<80;y++) rect(0,y,W,1, y<40 ? mix(top,mid,y/40) : mix(mid,low,(y-40)/40))
  if (flash>0) for (let y=0;y<80;y++) rect(0,y,W,1,mix(c.get(0,y),sun,0.5*flash))
  for (let i=0;i<8;i++) {
    const y = 6+i*8+Math.sin(t*0.5+i)*3
    for (let j=0;j<5;j++) {
      const x = ((i*53+j*37-t*6)%(W+70)+W+70)%(W+70)-35
      rect(x,y,26+hash(i+j)*30,3,mix(top,mid,0.55))
    }
  }
  if (phase>4.9 && phase<5.05) {
    let x = 40+hash(Math.floor(t/5.3))*110, y = 0
    while (y<58) { const nx = x+(hash(y+t)-0.5)*18; line(x,y,nx,y+6,white); x = nx; y += 6 }
  }
  // Jagged islands: Komodo on the horizon.
  for (let x=0;x<W;x++) {
    const a = x+Math.floor(t*2)
    const h = 62+Math.sin(a/9)*7+Math.sin(a/3.3)*3-Math.max(0,24-Math.abs(((a+40)%190)-95)*0.5)
    for (let y=Math.floor(h);y<82;y++) set(x,y,far)
    if ((x+Math.floor(t*2))%23===0) set(x,Math.floor(h)-1,light)
  }
  for (let x=0;x<W;x++) {
    const b = x+Math.floor(t*5)
    const h = 74+Math.sin(b/11)*4+Math.sin(b/4)*2+hash(b)*4
    for (let y=Math.floor(h);y<84;y++) set(x,y,near)
  }
  for (let y=82;y<H;y++) {
    const color = mix(sea,dark,(y-82)/26)
    rect(0,y,W,1,color)
    for (let j=0;j<9;j++) {
      const i = y*19+j, x = (hash(i)*W+W-t*(10+(y-82)))%W
      rect(x,y,1+hash(i+3)*7,1,mix(color,light,0.35+hash(i+9)*0.3))
    }
    rect(((y*7)%W+W-t*(y-78)*1.4)%W,y,3,1,mix(color,sun,0.5))
  }
  for (let i=0;i<70;i++) {
    const x = ((hash(i)*W+W-t*(70+hash(i+9)*40))%(W+30)+W+30)%(W+30)-15
    const y = (hash(i+77)*H+t*(60+hash(i+4)*40))%H
    set(x,y,mix(c.get(x,y),light,0.28))
    set(x-0.6,y-2,mix(c.get(x-1,y-2),light,0.18))
  }
}

const jet = [
  '  ccw',
  '   bbwcc',
  '     bnwwcc',
  ' nn   bnnwwc',
  ' cwbnbbnnnbwwcc',
  '  cwwwwwwbbnnnnw',
  ' nncccbbbbcccccwww',
  ' cwwnnnnnnnnnnnnnncc',
  ' nncccbbbbcccccwww',
  '  cwwwwwwbbnnnnw',
  ' cwbnbbnnnbwwcc',
  ' nn   bnnwwc',
  '     bnwwcc',
  '   bbwcc',
  '  ccw'
]
const drone = [
  '       nnrr', '     nrwwn', '  nnrwwnn', ' nrwwrrnnnn', 'nwwynnnryyn',
  ' nrwwrrnnnn', '  nnrwwnn', '     nrwwn', '       nnrr'
]
const guard = [
  '     nnnnnn', '   nryyyyyrnn', '  nrnnnnnnryyn', ' nrynwwwwnnnrn',
  'nnynnrwwrrnnyn', 'nyynnrwwrrnnyyn', 'nnynnrwwrrnnyn', ' nrynwwwwnnnrn',
  '  nrnnnnnnryyn', '   nryyyyyrnn', '     nnnnnn'
]
const swoop = [
  '    nn', '   noonn', '  noyynon', ' nnyyyynn', 'nooyyyyoon',
  ' nnyyyynn', '  noyynon', '   noonn', '    nn'
]
const pincer = [
  'nn      nn', 'nynn  nnyn', ' nynn nyn ', '  nynnnyn ', '   nwwwn  ',
  '  nynnnyn ', ' nynn nyn ', 'nynn  nnyn', 'nn      nn'
]
const splitter = [
  '    nnnnnn    ', '  nnrrwwrrnn  ', ' nnrwwyywwrnn ', 'nnrwwwwwwwwrnn',
  ' nnrwwyywwrnn ', '  nnrrwwrrnn  ', '    nnnnnn    '
]
const orbiter = [
  '   nnnnnn   ', '  nppppppn  ', ' npwwppwwpn ', 'npwwppppwwpn',
  ' npwwppwwpn ', '  nppppppn  ', '   nnnnnn   '
]
const dasher = [
  '     nn     ', '    nwnn    ', '   nwwnn    ', '  nwwyynnn  ', ' nwwyyyyrrn ',
  '  nwwyynnn  ', '   nwwnn    ', '    nwnn    ', '     nn     '
]
const mine = [
  '  n  nn  n  ', ' nrnnrrnnrn ', '  nrwwrrn   ', ' nnrwnnwrnn ',
  '  nrwwrrn   ', ' nrnnrrnnrn ', '  n  nn  n  '
]
const mini = [' nn ', 'nrrn', 'nrrn', ' nn ']
const sprites = { drone, guard, swoop, pincer, splitter, orbiter, dasher, mine, mini }
const colors = { n:ink, c:cyan, w:white, b:0x2676d3, r:rose, y:0xffbd30,
  o:0xff8a3d, p:0xb26cff, g:0x7dffb0, k:0x140f2c }

function sprite(rows,x,y,scale,lit,bank=0) {
  const origin = Math.floor(rows[Math.floor(rows.length/2)].length/2)
  rows.forEach((row,j)=>{
    const dy = j-Math.floor(rows.length/2)
    for (let i=0;i<row.length;i++) {
      const color = colors[row[i]]
      if (color) rect(x+(i-origin-Math.round(dy*bank*0.45))*scale,y+dy*scale,scale,scale,lit ? white : color)
    }
  })
}
function glow(x,y,r,color) {
  x = Math.round(x); y = Math.round(y)
  for (let i=-r; i<=r; i++) for (let j=-r; j<=r; j++) {
    const d = (i*i+j*j)/(r*r)
    if (d<1) set(x+i,y+j,mix(c.get(x+i,y+j),color,0.68*(1-d)**3))
  }
}
function ring(x,y,r,color) {
  for (let i=0;i<r*8;i++) set(x+r*Math.cos(i*0.8/r),y+r*Math.sin(i*0.8/r),color)
}
function plane(x,y,t,k=1,bank=0) {
  for (const side of [-1,1]) {
    const yy = y+side*3*k, len = (13+Math.sin(t*43)*4)*k
    glow(x-9*k,yy,8*k,cyan)
    rect(x-8*k-len,yy,len,1,0x318dfc)
    rect(x-8*k-len*0.66,yy-k,len*0.66,2*k,cyan)
    rect(x-13*k,yy-k,6*k,2*k,white)
  }
  sprite(jet,x,y,k,false,bank)
}
// Pari Hitam: manta wing span with a lit eye in the middle.
function pari(f) {
  const {x,y,age} = f
  const hot = f.hp<=f.maxhp/2, neon = hot ? rose : 0xba7bff
  for (const side of [-1,1]) {
    for (let i=0;i<23;i++) {
      const dx = Math.floor(i*0.013*i), w = 15-Math.floor(i/2)
      rect(x-dx,y+side*i,w,1,ink)
      rect(x-dx+2,y+side*i,w-3,1,i%4===0 ? neon : 0x533999)
    }
    const yy = y+side*17
    rect(x-15,yy-3,30,7,ink)
    rect(x-11,yy-2,20,2,neon)
    rect(x-14,yy-1,4,3,white)
    glow(x-12,yy,9,neon)
    rect(x+15,yy-1,8+Math.sin(age*40)*3,3,neon)
  }
  circle(x,y,15,ink)
  ring(x,y,13,neon)
  for (let i=0;i<8;i++) {
    const a = i*Math.PI/4+age*2
    circle(x+Math.cos(a)*11,y+Math.sin(a)*11,2,neon)
  }
  glow(x,y,13,neon)
  circle(x,y,7,f.hit ? white : neon)
  circle(x,y,5,ink)
  circle(x-2,y,3,f.fire<0.25 ? white : rose)
}
// Naga Alas: a sea serpent. Its aim state lights a warning line along the lunge path.
function naga(f) {
  const hot = f.hp<=f.maxhp/2
  const color = hot ? rose : 0x63e8b4
  for (let i=9;i>=1;i--) {
    const x = f.x+i*11, y = f.y+Math.sin(f.age*3-i*0.6)*4
    circle(x,y,Math.max(2,7-i*0.45),ink)
    circle(x,y,Math.max(1,5-i*0.4),color)
    circle(x-1,y-1,1,0x0f3a3a)
  }
  for (const side of [-1,1]) {
    rect(f.x-8,f.y+side*14,16,3,ink)
    rect(f.x-6,f.y+side*13,12,2,color)
  }
  circle(f.x,f.y,11,ink)
  circle(f.x,f.y,9,color)
  circle(f.x-3,f.y,4,f.state==='aim' ? white : rose)
  glow(f.x,f.y,f.state==='aim' ? 14 : 8,color)
  if (f.state==='aim' && Math.floor(f.age*12)%2) line(f.x-12,f.y,0,f.y,white)
  if (f.state==='lunge') for (let i=0;i<5;i++) rect(f.x+14+i*7,f.y-1,5,2,mix(color,white,0.4))
}
// Gurita Komodo: armored spiral, then an open core that takes damage.
function kraken(f) {
  const open = !f.armored
  const neon = open ? 0xffd95e : 0xb26cff
  for (let i=0;i<7;i++) {
    const a = i*Math.PI*2/7+f.age*0.7
    for (let j=1;j<=12;j++) {
      const r = 8+j*2.2
      const x = f.x+Math.cos(a+Math.sin(f.age*2+i)*0.25)*r
      const y = f.y+Math.sin(a+Math.sin(f.age*2+i)*0.25)*r*0.7
      circle(x,y,Math.max(1,4-j*0.22),i%2 ? neon : ink)
    }
  }
  circle(f.x,f.y,15,ink)
  circle(f.x,f.y,13,neon)
  circle(f.x,f.y,9,ink)
  circle(f.x,f.y,open ? 8 : 6,open ? white : 0x53307a)
  circle(f.x,f.y,open ? 4 : 3,open ? rose : neon)
  glow(f.x,f.y,open ? 16 : 10,neon)
  ring(f.x,f.y,open ? 17 : 19,open ? white : 0x9f7bff)
}

const letters = {
  S:'1111/1000/1111/0001/1111', E:'1111/1000/1110/1000/1111', L:'1000/1000/1000/1000/1111',
  A:'0110/1001/1111/1001/1001', T:'1111/0110/0110/0110/0110', 9:'1111/1001/1111/0001/1111',
  K:'1001/1010/1100/1010/1001', H:'1001/1001/1111/1001/1001'
}
function letter(ch,x,y,k,color,italic=0) {
  letters[ch].split('/').forEach((row,j)=>{
    for (let i=0;i<4;i++) if (row[i]==='1') rect(x+i*k-j*italic,y+j*k,k,k,color)
  })
}
function title(t) {
  for (const shadow of [3,0]) [...'SELAT99'].forEach((ch,i)=>{
    letter(ch,28+i*20+(i>=5?6:0),16+shadow,4,shadow ? ink : i<5 ? white : 0xffc331,1)
  })
  plane(94,60+Math.sin(t*2)*2,t,2,Math.sin(t)*0.4)
}

// Operator portrait, drawn into the radio panel. Original character: RANTAU.
export const FACE_W = 16, FACE_H = 14
const face = [
  '................',
  '.....hhhhhh.....',
  '....hhhhhhhh....',
  '...hhHhhhHhhh...',
  '...hhsssssshh...',
  '...hssessessh...',
  '...hssssssssh...',
  '...hsssmmsssh...',
  '...tsssssssst...',
  '..ttJJJJJJJJtt..',
  '...sJJJJJJJJs...',
  '....JJJJJJJJ....',
  '....JJJJJJJJ....',
  '...jjJJJJJJjj...'
]
const faceColors = { '.':0x0b1230, h:0x201a3a, H:0x3d3160, s:0xffc9a0, S:0xd98f6e,
  e:0x1b1526, m:0xb4525e, t:0x35d6c8, T:0x0f6f74, j:0x24305c, J:0x3a4f8c }
export function portrait(t, talk) {
  const grid = face.map(row => row.split(''))
  if (t%3.7<0.12) for (let x=0;x<FACE_W;x++) if (grid[5][x]==='e') grid[5][x]='s'
  if (talk) { grid[8][6]='m'; grid[8][7]='m'; grid[8][8]='S' }
  const out = new Uint32Array(FACE_W*FACE_H)
  grid.forEach((row,y)=>row.forEach((ch,x)=>{ out[y*FACE_W+x] = faceColors[ch] }))
  return out
}

export function render(g) {
  const t = g.time
  if (g.level===1) savanna(t)
  else if (g.level===2) stormSky(t)
  else horizon(t,g.mode==='title')
  if (g.mode==='title') title(t)
  else {
    for (const f of g.foes) {
      if (f.boss) {
        if (f.kind==='naga') naga(f)
        else if (f.kind==='kraken') kraken(f)
        else pari(f)
        continue
      }
      rect(f.x+4,f.y-1,6,2,0xff7029)
      sprite(f.heavy ? guard : sprites[f.kind] ?? drone,f.x,f.y,1,f.hit>0)
      if (f.kind==='dasher' && f.age<1.1) glow(f.x,f.y,7,Math.floor(f.age*16)%2 ? 0xffef69 : white)
      if (f.cargo) rect(f.x-2,f.y-8,5,2,0xffef69)
    }
    for (const s of g.shots) {
      const color = s.seek ? 0x5affa1 : s.vy ? 0xffde48 : cyan
      line(s.x-7,s.y-s.vy/24+1,s.x,s.y+1,color)
      line(s.x-6,s.y-s.vy/24,s.x,s.y,white)
      glow(s.x,s.y,5,color)
    }
    for (const e of g.effects) {
      const p = e.age/0.45, r = e.size*Math.sqrt(p)
      if (p<0.6) {
        glow(e.x,e.y,e.size,e.color)
        ring(e.x,e.y,r,e.color)
        circle(e.x,e.y,e.size*(0.6-p),p<0.23 ? white : e.color)
      }
      for (let i=0;i<11;i++) {
        const a = i*2.4, d = r*(0.6+hash(i))
        rect(e.x+Math.cos(a)*d,e.y+Math.sin(a)*d,Math.ceil(3*(1-p)),1,i%2 ? white : e.color)
      }
    }
    if (g.pulse>0) ring(g.x,g.y,5+165*(0.55-g.pulse),cyan)
    if (g.invincible>0) ring(g.x,g.y,12,Math.floor(t*9)%2 ? cyan : white)
    if (g.lives) plane(g.x,g.y,t,1,g.bank)
    for (const d of g.drops) {
      const color = d.type==='HATI' ? 0xff5775 : d.type==='KIPAS' ? 0xffd04f : 0x45ffd8
      glow(d.x,d.y,13,color)
      circle(d.x,d.y,7,ink)
      ring(d.x,d.y,6,color)
      letter(d.type[0],d.x-2,d.y-2,1,white)
    }
    for (const o of g.orbs) {
      circle(o.x,o.y,3,0x650832)
      circle(o.x,o.y,2,rose)
      circle(o.x,o.y,1,white)
    }
  }
  return c.pixels()
}

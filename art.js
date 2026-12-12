import { createCanvas } from 'tui'
import { W, H, bossHP } from './flight.js'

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
const colors = { n:ink, c:cyan, w:white, b:0x2676d3, r:rose, y:0xffbd30 }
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
function leviathan(f) {
  const {x,y,age} = f
  const hot = f.hp<=bossHP/2, neon = hot ? rose : 0xba7bff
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
export function render(g) {
  const t = g.time
  horizon(t,g.mode==='title')
  if (g.mode==='title') title(t)
  else {
    for (const f of g.foes) {
      if (f.boss) leviathan(f)
      else {
        rect(f.x+4,f.y-1,6,2,0xff7029)
        sprite(f.heavy ? guard : drone,f.x,f.y,1,f.hit>0)
        if (f.cargo) rect(f.x-2,f.y-8,5,2,0xffef69)
      }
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

import { World, palettes, type Form } from './simulation'

const black = '#090a0c'
const SPRITE_SIZE = 96
const SPRITE_HALF = SPRITE_SIZE / 2
const SPRITE_RADIUS = 30
const AURA_SIZE = 64
const AURA_HALF = AURA_SIZE / 2
const TAU = Math.PI * 2

function parseHex(hex: string): [number, number, number] {
  const h = hex.replace('#', '')
  if (h.length === 3) {
    return [parseInt(h[0] + h[0], 16), parseInt(h[1] + h[1], 16), parseInt(h[2] + h[2], 16)]
  }
  return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)]
}

function rgba([r, g, b]: [number, number, number], a: number) {
  return `rgba(${r},${g},${b},${a})`
}

function bright([r, g, b]: [number, number, number], mix: number, a = 1) {
  const rr = Math.round(r + (255 - r) * mix)
  const gg = Math.round(g + (255 - g) * mix)
  const bb = Math.round(b + (255 - b) * mix)
  return `rgba(${rr},${gg},${bb},${a})`
}

function traceSmoothLoop(ctx: CanvasRenderingContext2D, pts: [number, number][]) {
  const n = pts.length
  const midX = (i: number) => (pts[i][0] + pts[(i + 1) % n][0]) * 0.5
  const midY = (i: number) => (pts[i][1] + pts[(i + 1) % n][1]) * 0.5
  ctx.beginPath()
  ctx.moveTo(midX(n - 1), midY(n - 1))
  for (let i = 0; i < n; i++) {
    ctx.quadraticCurveTo(pts[i][0], pts[i][1], midX(i), midY(i))
  }
  ctx.closePath()
}

function makeAuraSprite(rgb: [number, number, number]): HTMLCanvasElement {
  const c = document.createElement('canvas')
  c.width = c.height = AURA_SIZE
  const ctx = c.getContext('2d')!
  const g = ctx.createRadialGradient(AURA_HALF, AURA_HALF, 0, AURA_HALF, AURA_HALF, AURA_HALF)
  g.addColorStop(0, rgba(rgb, 0.72))
  g.addColorStop(0.38, rgba(rgb, 0.34))
  g.addColorStop(0.72, rgba(rgb, 0.1))
  g.addColorStop(1, rgba(rgb, 0))
  ctx.fillStyle = g
  ctx.fillRect(0, 0, AURA_SIZE, AURA_SIZE)
  return c
}

function makeBodySprite(
  rgb: [number, number, number],
  form: Form,
  nuclei: boolean,
  variant: number,
): HTMLCanvasElement {
  const c = document.createElement('canvas')
  c.width = c.height = SPRITE_SIZE
  const ctx = c.getContext('2d')!
  ctx.translate(SPRITE_HALF, SPRITE_HALF)
  const R = SPRITE_RADIUS

  const fillCytoplasm = (rx = 0, ry = 0, rad = R * 1.1) => {
    const g = ctx.createRadialGradient(rx - rad * 0.2, ry - rad * 0.2, rad * 0.08, rx, ry, rad)
    g.addColorStop(0, bright(rgb, 0.35, 0.94))
    g.addColorStop(0.62, rgba(rgb, 0.78))
    g.addColorStop(1, rgba(rgb, 0.56))
    return g
  }

  const drawNucleus = (nx: number, ny: number, nr: number) => {
    if (!nuclei) return
    ctx.beginPath()
    ctx.arc(nx, ny, nr * 1.35, 0, TAU)
    ctx.fillStyle = rgba(rgb, 0.35)
    ctx.fill()
    ctx.beginPath()
    ctx.arc(nx, ny, nr, 0, TAU)
    ctx.fillStyle = bright(rgb, 0.72, 0.95)
    ctx.fill()
  }

  switch (form) {
    case 'orb': {
      ctx.beginPath()
      ctx.arc(0, 0, R, 0, TAU)
      ctx.fillStyle = rgba(rgb, 1)
      ctx.fill()
      if (nuclei) {
        ctx.beginPath()
        ctx.arc(-R * 0.24, -R * 0.24, R * 0.32, 0, TAU)
        ctx.fillStyle = bright(rgb, 0.6, 0.65)
        ctx.fill()
      }
      break
    }
    case 'cell': {
      ctx.beginPath()
      ctx.arc(0, 0, R, 0, TAU)
      ctx.fillStyle = fillCytoplasm()
      ctx.fill()
      ctx.lineWidth = R * 0.14
      ctx.strokeStyle = bright(rgb, 0.22, 0.95)
      ctx.stroke()
      drawNucleus(-R * 0.18, -R * 0.14, R * 0.28)
      break
    }
    case 'amoeba': {
      const pts: [number, number][] = []
      const steps = 20
      const p1 = variant * 1.7 + 0.4
      const p2 = variant * 2.5 + 1.1
      const p3 = variant * 0.9 + 2.2
      for (let i = 0; i < steps; i++) {
        const a = (i / steps) * TAU
        const mod =
          0.95 +
          0.17 * Math.sin(3 * a + p1) +
          0.11 * Math.cos(5 * a + p2) +
          0.07 * Math.sin(2 * a + p3)
        const rr = R * mod
        pts.push([Math.cos(a) * rr, Math.sin(a) * rr])
      }
      traceSmoothLoop(ctx, pts)
      ctx.fillStyle = fillCytoplasm(0, 0, R * 1.2)
      ctx.fill()
      ctx.lineWidth = R * 0.12
      ctx.strokeStyle = bright(rgb, 0.28, 0.92)
      ctx.stroke()
      drawNucleus(Math.cos(p1) * R * 0.2, Math.sin(p2) * R * 0.18, R * 0.26)
      break
    }
    case 'capsule': {
      const len = R * 0.85
      const rad = R * 0.62
      ctx.beginPath()
      ctx.arc(len, 0, rad, -Math.PI / 2, Math.PI / 2)
      ctx.arc(-len, 0, rad, Math.PI / 2, (Math.PI * 3) / 2)
      ctx.closePath()
      ctx.fillStyle = fillCytoplasm(0, 0, R * 1.35)
      ctx.fill()
      ctx.lineWidth = R * 0.12
      ctx.strokeStyle = bright(rgb, 0.25, 0.95)
      ctx.stroke()
      if (nuclei) {
        drawNucleus(-len * 0.45, 0, R * 0.2)
        drawNucleus(len * 0.45, 0, R * 0.2)
      }
      break
    }
    case 'flagellate': {
      ctx.beginPath()
      ctx.moveTo(R * 1.15, 0)
      ctx.bezierCurveTo(R * 1.1, R * 0.85, -R * 0.15, R * 0.72, -R * 1.35, 0)
      ctx.bezierCurveTo(-R * 0.15, -R * 0.72, R * 1.1, -R * 0.85, R * 1.15, 0)
      ctx.closePath()
      ctx.fillStyle = fillCytoplasm(R * 0.25, 0, R * 1.25)
      ctx.fill()
      ctx.lineWidth = R * 0.1
      ctx.strokeStyle = bright(rgb, 0.25, 0.92)
      ctx.stroke()
      ctx.beginPath()
      ctx.moveTo(-R * 1.25, 0)
      ctx.quadraticCurveTo(-R * 1.55, R * 0.22, -R * 1.78, -R * 0.08)
      ctx.lineWidth = R * 0.1
      ctx.lineCap = 'round'
      ctx.strokeStyle = bright(rgb, 0.35, 0.7)
      ctx.stroke()
      drawNucleus(R * 0.35, 0, R * 0.26)
      break
    }
    case 'ring': {
      ctx.beginPath()
      ctx.arc(0, 0, R * 0.9, 0, TAU)
      ctx.fillStyle = rgba(rgb, 0.16)
      ctx.fill()
      ctx.lineWidth = R * 0.24
      ctx.strokeStyle = bright(rgb, 0.15, 0.95)
      ctx.stroke()
      if (nuclei) {
        drawNucleus(0, 0, R * 0.24)
      } else {
        ctx.beginPath()
        ctx.arc(0, 0, R * 0.16, 0, TAU)
        ctx.fillStyle = bright(rgb, 0.45, 0.7)
        ctx.fill()
      }
      break
    }
    case 'diatom': {
      const pts: [number, number][] = []
      const steps = 18
      for (let i = 0; i < steps; i++) {
        const a = (i / steps) * TAU
        const rr = R * (0.9 + 0.24 * Math.cos(6 * a))
        pts.push([Math.cos(a) * rr, Math.sin(a) * rr])
      }
      traceSmoothLoop(ctx, pts)
      ctx.fillStyle = fillCytoplasm(0, 0, R * 1.15)
      ctx.fill()
      ctx.lineWidth = R * 0.11
      ctx.strokeStyle = bright(rgb, 0.35, 0.95)
      ctx.stroke()
      ctx.beginPath()
      ctx.arc(0, 0, R * 0.52, 0, TAU)
      ctx.lineWidth = R * 0.08
      ctx.strokeStyle = bright(rgb, 0.5, 0.55)
      ctx.stroke()
      drawNucleus(0, 0, R * 0.22)
      break
    }
    case 'spore': {
      const buds: [number, number, number][] = [
        [R * 0.36, 0, R * 0.62],
        [-R * 0.26, R * 0.32, R * 0.56],
        [-R * 0.24, -R * 0.32, R * 0.54],
      ]
      for (const [bx, by, br] of buds) {
        ctx.beginPath()
        ctx.arc(bx, by, br, 0, TAU)
        ctx.fillStyle = fillCytoplasm(bx, by, br * 1.1)
        ctx.fill()
        ctx.lineWidth = R * 0.1
        ctx.strokeStyle = bright(rgb, 0.25, 0.9)
        ctx.stroke()
      }
      if (nuclei) {
        for (const [bx, by, br] of buds) drawNucleus(bx, by, br * 0.3)
      }
      break
    }
  }
  return c
}

type SpeciesCache = {
  key: string
  aura: HTMLCanvasElement
  bodies: HTMLCanvasElement[]
}

export class Viewport {
  world: World
  canvas: HTMLCanvasElement
  ctx: CanvasRenderingContext2D
  zoom = 1
  left = 0
  top = 0
  dirty = true
  private cache: SpeciesCache[] = []
  constructor(canvas: HTMLCanvasElement, world: World) {
    this.canvas = canvas
    this.ctx = canvas.getContext('2d', { alpha: false })!
    this.world = world
    this.resize()
  }
  private ensureSprites() {
    const { palette, species, speciesForms, nuclei } = this.world.config
    const colors = palettes[palette]
    for (let t = 0; t < species; t++) {
      const form: Form = speciesForms?.[t] ?? 'orb'
      const color = colors[t]
      const key = `${color}|${form}|${nuclei ? 1 : 0}`
      if (this.cache[t]?.key === key) continue
      const rgb = parseHex(color)
      const variants = form === 'amoeba' ? 4 : 1
      const bodies = Array.from({ length: variants }, (_, v) => makeBodySprite(rgb, form, !!nuclei, v))
      this.cache[t] = { key, aura: makeAuraSprite(rgb), bodies }
    }
  }
  resize() {
    const { canvas: c, world: w } = this,
      dpr = Math.min(devicePixelRatio, 2)
    c.width = Math.round(c.clientWidth * dpr)
    c.height = Math.round(c.clientHeight * dpr)
    if (!c.width || !c.height) return
    w.resize(c.width / c.height)
    this.pan(0, 0)
    this.draw()
  }
  position(clientX: number, clientY: number) {
    const box = this.canvas.getBoundingClientRect()
    return {
      x: this.left + (((clientX - box.left) / box.width) * this.world.width) / this.zoom,
      y: this.top + (((clientY - box.top) / box.height) * this.world.height) / this.zoom,
    }
  }
  pan(dx: number, dy: number) {
    const { world: w, canvas: c, zoom: z } = this
    this.left = Math.max(
      0,
      Math.min(w.width * (1 - 1 / z), this.left - (dx * w.width) / c.clientWidth / z),
    )
    this.top = Math.max(
      0,
      Math.min(w.height * (1 - 1 / z), this.top - (dy * w.height) / c.clientHeight / z),
    )
    this.dirty = true
  }
  scale(z: number, px = 0.5, py = 0.5) {
    z = Math.min(5, Math.max(1, z))
    this.left += this.world.width * (1 / this.zoom - 1 / z) * px
    this.top += this.world.height * (1 / this.zoom - 1 / z) * py
    this.zoom = z
    this.pan(0, 0)
  }
  draw() {
    const { canvas, ctx, world: w, zoom: z } = this
    const { width, height } = canvas
    if (!width || !height) return
    const scale = (width / w.width) * z
    const { count, size, trails, grid, speciesForms, speciesSizes, membrane = 0 } = w.config
    this.ensureSprites()
    ctx.setTransform(1, 0, 0, 1, 0, 0)
    ctx.fillStyle = black
    ctx.globalAlpha = this.dirty ? 1 : Math.exp(-trails * 0.038)
    ctx.fillRect(0, 0, width, height)
    ctx.globalAlpha = 1
    this.dirty = false
    if (grid) {
      ctx.fillStyle = '#363638'
      const step = scale * 40
      for (let i = (-this.left * scale) % step; i < width; i += step) {
        for (let j = (-this.top * scale) % step; j < height; j += step) ctx.fillRect(i, j, 2, 2)
      }
    }
    const baseRadius = ((2.7 * size) / 100) * scale
    const padRatio = SPRITE_HALF / SPRITE_RADIUS

    // Pass 1: Soft translucent cytoplasmic membrane halo so clustered cells visually merge.
    if (membrane > 0) {
      ctx.globalAlpha = (membrane / 100) * 0.34
      const auraFactor = 2.1 + (membrane / 100) * 1.15
      for (let i = 0; i < count; i++) {
        const t = w.type[i]
        const x = (w.x[i] - this.left) * scale
        const y = (w.y[i] - this.top) * scale
        const spSize = speciesSizes?.[t] ?? 1
        const r = Math.max(0.85, baseRadius * spSize * (0.76 + ((i * 37) % 101) * 0.0046))
        const ar = r * auraFactor
        if (x < -ar || y < -ar || x > width + ar || y > height + ar) continue
        ctx.drawImage(this.cache[t].aura, x - ar, y - ar, ar * 2, ar * 2)
      }
      ctx.globalAlpha = 1
    }

    // Pass 2: Distinct cellular / organic morphology bodies.
    let transformed = false
    const ticks = w.ticks
    for (let i = 0; i < count; i++) {
      const t = w.type[i]
      const x = (w.x[i] - this.left) * scale
      const y = (w.y[i] - this.top) * scale
      const spSize = speciesSizes?.[t] ?? 1
      const r = Math.max(0.85, baseRadius * spSize * (0.76 + ((i * 37) % 101) * 0.0046))
      const cull = r * 2
      if (x < -cull || y < -cull || x > width + cull || y > height + cull) continue

      const form: Form = speciesForms?.[t] ?? 'orb'
      const bodies = this.cache[t].bodies

      if (form === 'capsule' || form === 'flagellate') {
        const vx = w.vx[i],
          vy = w.vy[i],
          sq = vx * vx + vy * vy
        const angle = sq > 0.004 ? Math.atan2(vy, vx) : i * 2.39996
        const speed = sq > 0.004 ? Math.sqrt(sq) : 0
        const stretch = 1 + Math.min(0.28, speed * 0.06)
        const k = r / SPRITE_RADIUS
        const cos = Math.cos(angle),
          sin = Math.sin(angle)
        const sx = k * stretch,
          sy = k / Math.sqrt(stretch)
        ctx.setTransform(cos * sx, sin * sx, -sin * sy, cos * sy, x, y)
        ctx.drawImage(bodies[0], -SPRITE_HALF, -SPRITE_HALF)
        transformed = true
      } else if (form === 'amoeba' || form === 'spore' || form === 'diatom') {
        const dir = i & 1 ? 1 : -1
        const angle = i * 2.39996 + ticks * (form === 'amoeba' ? 0.014 : 0.006) * dir
        const squish =
          form === 'amoeba' ? 1 + 0.075 * Math.sin(ticks * 0.09 + i * 0.7) : 1
        const k = r / SPRITE_RADIUS
        const cos = Math.cos(angle),
          sin = Math.sin(angle)
        const sx = k * squish,
          sy = k / squish
        const sprite = bodies.length > 1 ? bodies[i & 3] : bodies[0]
        ctx.setTransform(cos * sx, sin * sx, -sin * sy, cos * sy, x, y)
        ctx.drawImage(sprite, -SPRITE_HALF, -SPRITE_HALF)
        transformed = true
      } else {
        if (transformed) {
          ctx.setTransform(1, 0, 0, 1, 0, 0)
          transformed = false
        }
        const half = r * padRatio
        ctx.drawImage(bodies[0], x - half, y - half, half * 2, half * 2)
      }
    }
    if (transformed) ctx.setTransform(1, 0, 0, 1, 0, 0)
  }
}

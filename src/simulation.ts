export const names = ['Colonies', 'Vortex', 'Lattice', 'Tides', 'Orbits', 'Bloom']
export const palettes = {
  Spectrum: ['#36e4cf', '#488fff', '#c192ff', '#ff5482', '#ff793d', '#ffda4f', '#a5ed56', '#ebeef2'],
  Marine: ['#00a4ff', '#46e7ff', '#cae5ff', '#5264ff', '#02c4ae', '#8cffc6', '#c69cff', '#ffffff'],
  Ember: ['#ff453c', '#ff906b', '#faca60', '#ff589e', '#ff7415', '#f6e0b2', '#e5346c', '#ffffff'],
  Mono: ['#fff', '#bbb', '#777', '#ddd', '#999', '#eee', '#888', '#ccc'],
}
export type Palette = keyof typeof palettes
export type Tool = 'Move' | 'Attract' | 'Repel' | 'Swirl' | 'Seed' | 'Erase'
export type Config = {
  preset: number
  seed: number
  count: number
  species: number
  range: number
  friction: number
  trails: number
  matrix: number[]
  size: number
  palette: Palette
  grid: boolean
  wrap: boolean
}
export const MAX = 6000
export const RATE = 32
const TAU = Math.PI * 2
const clamp = (x: number, low: number, high: number) => Math.min(high, Math.max(low, x))
const wrap = (x: number, n: number) => x - Math.floor(x / n) * n
function generator(seed: number) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed / 4294967296
  }
}

export function rules(p: number, n: number, seed: number) {
  const rand = generator(seed)
  return Array.from({ length: n * n }, (_, i) => {
    const a = Math.floor(i / n),
      b = i % n,
      d = (b - a + n) % n
    const same = d === 0,
      next = d === 1,
      prev = d === n - 1
    switch (p) {
      case 0:
        return same ? 0.38 : next ? 0.34 : prev ? -0.18 : d === 2 ? 0.04 : -0.24
      case 1:
        return same ? 0.28 : next ? 0.68 : prev ? -0.48 : 0.05
      case 2:
        return same ? -0.78 : next || prev ? 0.32 : -0.06
      case 3:
        return same ? 0.08 : next ? 0.81 : prev ? -0.65 : -0.14
      case 4:
        return same ? (a % 2 ? -0.3 : 0.65) : (a ^ 1) === b ? (a % 2 ? 0.58 : -0.24) : -0.36
      case 5:
        return same ? 0.54 : next || prev ? 0.25 : -0.03
      default:
        return Math.round((rand() * 1.45 - (same ? 0.5 : 0.76)) * 100) / 100
    }
  })
}
export function preset(p = 0, seed = 4857): Config {
  const species = [6, 5, 4, 6, 6, 5][p] ?? 3 + (seed % 5)
  return {
    preset: p,
    seed,
    count: [3600, 3000, 2600, 3200, 3000, 4000][p] ?? 3200,
    range: [54, 75, 50, 56, 78, 68][p] ?? 60,
    species,
    friction: [18, 12, 28, 14, 19, 21][p] ?? 17,
    matrix: rules(p, species, seed),
    trails: [32, 65, 0, 57, 42, 26][p] ?? 38,
    palette: 'Spectrum',
    size: 100,
    grid: false,
    wrap: true,
  }
}
export type Snapshot = {
  config: Config
  ticks: number
  width: number
  height: number
  particles: number[]
}
export class World {
  config: Config
  width = 1200
  height = 800
  x = new Float32Array(MAX)
  y = new Float32Array(MAX)
  vx = new Float32Array(MAX)
  vy = new Float32Array(MAX)
  type = new Uint8Array(MAX)
  private fx = new Float32Array(MAX)
  private fy = new Float32Array(MAX)
  private head = new Int32Array(4096)
  private next = new Int32Array(MAX)
  ticks = 0
  pointer: { x: number; y: number; tool: Tool } | null = null
  constructor(c: Config) {
    this.config = c
    this.restart()
  }
  resize(ratio: number) {
    const w = Math.sqrt(960000 * ratio),
      h = 960000 / w
    for (let i = 0; i < this.config.count; i++) {
      this.x[i] *= w / this.width
      this.y[i] *= h / this.height
    }
    this.width = w
    this.height = h
  }
  snapshot(): Snapshot {
    const particles = []
    for (let i = 0; i < this.config.count; i++)
      particles.push(this.x[i], this.y[i], this.vx[i], this.vy[i], this.type[i])
    return {
      config: structuredClone(this.config),
      ticks: this.ticks,
      width: this.width,
      height: this.height,
      particles,
    }
  }
  restore(s: Snapshot) {
    this.config = structuredClone(s.config)
    this.ticks = s.ticks
    for (let i = 0; i < this.config.count; i++) {
      this.x[i] = (s.particles[i * 5] * this.width) / s.width
      this.y[i] = (s.particles[i * 5 + 1] * this.height) / s.height
      this.vx[i] = s.particles[i * 5 + 2]
      this.vy[i] = s.particles[i * 5 + 3]
      this.type[i] = s.particles[i * 5 + 4]
    }
  }
  restart() {
    const { seed, preset: p, count, species: n } = this.config
    const rand = generator(seed)
    this.ticks = 0
    // Uneven starting density gives the local interactions room to develop.
    const centers = [
      [0.17, 0.24, 108],
      [0.49, 0.49, 150],
      [0.81, 0.24, 99],
      [0.77, 0.77, 126],
      [0.2, 0.75, 104],
      [0.41, 0.09, 67],
      [0.96, 0.56, 77],
      [0.08, 0.54, 52],
      [0.48, 0.9, 70],
      [0.63, 0.16, 56],
      [0.33, 0.41, 50],
      [0.65, 0.51, 49],
      [0.03, 0.94, 60],
      [0.94, 0.04, 47],
      [0.3, 0.06, 38],
    ]
    const total = centers.reduce((sum, c) => sum + c[2] ** 2, 0)
    for (let i = 0; i < count; i++) {
      let x = rand() * this.width,
        y = rand() * this.height,
        t = i % n,
        angle = rand() * TAU
      if ((p === 0 || p === 5 || p === 4) && rand() < 0.82) {
        let v = rand() * total,
          k = 0
        while (k < centers.length - 1 && (v -= centers[k][2] ** 2) > 0) k++
        const [cx, cy, r] = centers[k]
        const radius = Math.sqrt(rand())
        const a = angle + radius * 3
        const dist = r * radius * (1 + 0.16 * Math.sin(a * 3 + k) + 0.09 * Math.cos(angle * 5))
        x = cx * this.width + dist * Math.cos(a)
        y = cy * this.height + dist * Math.sin(a)
        t =
          (k * 5 + Math.floor(radius * radius * 2.6 + 0.22 * Math.sin(angle * 2) + rand() * 0.3 + 1)) % n
      } else if (p === 3) {
        t = Math.floor(n * wrap(y / this.height + Math.sin(x * 0.012) * 0.12 + rand() * 0.1, 1))
      }
      this.x[i] = wrap(x, this.width)
      this.y[i] = wrap(y, this.height)
      this.vx[i] = Math.cos(angle)
      this.vy[i] = Math.sin(angle)
      this.type[i] = t
    }
  }
  setConfig(c: Config) {
    const prev = this.config
    for (let i = 0; i < c.count; i++) {
      if (i >= prev.count) {
        this.x[i] = Math.random() * this.width
        this.y[i] = Math.random() * this.height
        this.vx[i] = this.vy[i] = 0
        this.type[i] = i % c.species
      } else if (c.species !== prev.species) {
        if (this.type[i] >= c.species || (c.species > prev.species && i % c.species >= prev.species))
          this.type[i] = i % c.species
      }
    }
    this.config = c
  }
  brush(tool: Tool, x: number, y: number, species: number) {
    const c = this.config
    let count = c.count
    if (tool === 'Seed') {
      for (let i = 0; i < 12 && count < MAX; i++, count++) {
        this.x[count] = clamp(x + Math.random() * 64 - 32, 0, this.width - 0.01)
        this.y[count] = clamp(y + Math.random() * 64 - 32, 0, this.height - 0.01)
        this.vx[count] = this.vy[count] = 0
        this.type[count] = species
      }
    } else if (tool === 'Erase') {
      for (let i = count - 1; i >= 0; i--) {
        if ((this.x[i] - x) ** 2 + (this.y[i] - y) ** 2 < 54 ** 2) {
          count--
          for (const arr of [this.x, this.y, this.vx, this.vy, this.type]) arr[i] = arr[count]
        }
      }
    }
    this.config = { ...c, count }
  }
  step() {
    const { x, y, vx, vy, fx, fy, type, width: w, height: h, next, head, config: c } = this
    const { count, range: r, matrix: m, species: n, wrap: loop, preset: p } = c
    const cols = Math.max(3, Math.floor(w / r)),
      rows = Math.max(3, Math.floor(h / r))
    if (cols * rows > head.length) this.head = new Int32Array(cols * rows)
    const cells = this.head
    cells.fill(-1, 0, cols * rows)
    const spin = [0.085, 0.32, 0, 0.012, 0.15, -0.04][p] ?? 0
    const core = p === 2 ? 15 : 11.5
    const strength = Math.min(1.5, 62 / r)
    const invCore = 1 / core,
      falloffScale = 2 / (r - core),
      forceScale = 0.092 * strength
    // Insert after visiting neighbors so each pair contributes exactly once.
    // Each species reads its own row, so the two forces needn't be equal.
    for (let i = 0; i < count; i++) {
      const xi = x[i],
        yi = y[i],
        a = type[i]
      let ax = 0,
        ay = 0
      const cx = Math.min(cols - 1, Math.floor((xi * cols) / w)),
        cy = Math.min(rows - 1, Math.floor((yi * rows) / h))
      for (let by = cy - 1; by <= cy + 1; by++) {
        const oy = by < 0 ? -h : by >= rows ? h : 0
        if (oy && !loop) continue
        const row = (by < 0 ? rows - 1 : by >= rows ? 0 : by) * cols
        for (let bx = cx - 1; bx <= cx + 1; bx++) {
          const ox = bx < 0 ? -w : bx >= cols ? w : 0
          if (ox && !loop) continue
          const cell = row + (bx < 0 ? cols - 1 : bx >= cols ? 0 : bx)
          for (let j = cells[cell]; j >= 0; j = next[j]) {
            const dx = x[j] + ox - xi,
              dy = y[j] + oy - yi,
              dd = dx * dx + dy * dy
            if (dd >= r * r || dd < 0.000001) continue
            const d = Math.sqrt(dd),
              b = type[j]
            let fa,
              fb,
              turn = 0
            if (d < core) {
              fa = fb = 2.6 * (invCore - 1 / d)
            } else {
              const falloff = ((1 - Math.abs((d - core) * falloffScale - 1)) * forceScale) / d
              fa = m[a * n + b] * falloff
              fb = m[b * n + a] * falloff
              turn = spin * falloff
            }
            ax += fa * dx - dy * turn
            ay += fa * dy + dx * turn
            fx[j] -= fb * dx - dy * turn
            fy[j] -= fb * dy + dx * turn
          }
        }
      }
      fx[i] = ax
      fy[i] = ay
      next[i] = cells[cy * cols + cx]
      cells[cy * cols + cx] = i
    }
    const damping = 1 - c.friction / 100
    for (let i = 0; i < count; i++) {
      const ptr = this.pointer
      if (ptr) {
        const dx = ptr.x - x[i],
          dy = ptr.y - y[i],
          d = Math.hypot(dx, dy)
        if (d < 185) {
          const f = (((1 - d / 185) * 2.6) / (d + 1)) * (ptr.tool === 'Repel' ? -1 : 1)
          fx[i] += f * (ptr.tool === 'Swirl' ? dy : dx)
          fy[i] += f * (ptr.tool === 'Swirl' ? -dx : dy)
        }
      }
      let u = vx[i] * damping + fx[i],
        v = vy[i] * damping + fy[i]
      const sq = u * u + v * v
      if (sq > 36) {
        const f = 6 / Math.sqrt(sq)
        u *= f
        v *= f
      }
      let xx = x[i] + u,
        yy = y[i] + v
      if (loop) {
        xx = wrap(xx, w)
        yy = wrap(yy, h)
      } else {
        if (xx < 0 || xx >= w) u *= -1
        if (yy < 0 || yy >= h) v *= -1
        xx = clamp(xx, 0, w - 0.01)
        yy = clamp(yy, 0, h - 0.01)
      }
      vx[i] = u
      vy[i] = v
      x[i] = xx
      y[i] = yy
    }
    this.ticks++
  }
}

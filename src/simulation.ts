export const names = ['Colonies', 'Rosettes', 'Swarm', 'Cyclones', 'Ribbons', 'Helix']
export const palettes = {
  Spectrum: ['#36e4cf', '#488fff', '#c192ff', '#ff5482', '#ff793d', '#ffda4f', '#a5ed56', '#ebeef2'],
  Marine: ['#00a4ff', '#46e7ff', '#cae5ff', '#5264ff', '#02c4ae', '#8cffc6', '#c69cff', '#ffffff'],
  Ember: ['#ff453c', '#ff906b', '#faca60', '#ff589e', '#ff7415', '#f6e0b2', '#e5346c', '#ffffff'],
  Mono: ['#fff', '#bbb', '#777', '#ddd', '#999', '#eee', '#888', '#ccc'],
}
export type Palette = keyof typeof palettes
export const forms = [
  'amoeba',
  'cell',
  'capsule',
  'flagellate',
  'ring',
  'diatom',
  'spore',
  'orb',
] as const
export type Form = (typeof forms)[number]
export const formLabels: Record<Form, string> = {
  amoeba: 'Amoeba',
  cell: 'Cell',
  capsule: 'Bacillus',
  flagellate: 'Swimmer',
  ring: 'Ring',
  diatom: 'Diatom',
  spore: 'Spore',
  orb: 'Orb',
}
export type Tool = 'Move' | 'Attract' | 'Repel' | 'Swirl' | 'Seed' | 'Feed' | 'Erase'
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
  speciesSizes: number[]
  speciesForms: Form[]
  nuclei: boolean
  sizePhysics: boolean
  ecology: boolean
  metabolism: number
  feeding: number
  mutation: number
  field: boolean
  fieldStrength: number
  fieldPheromone: number
  fieldOpacity: number
}
export const MAX = 6000
export const RATE = 32
export const HISTORY_LEN = 72
export const FIELD_W = 72
export const FIELD_H = 48
const FIELD_LEN = FIELD_W * FIELD_H
function hexToUnitRgb(hex: string): [number, number, number] {
  const h = hex.replace('#', '')
  if (h.length === 3) {
    return [
      parseInt(h[0] + h[0], 16) / 255,
      parseInt(h[1] + h[1], 16) / 255,
      parseInt(h[2] + h[2], 16) / 255,
    ]
  }
  return [
    parseInt(h.slice(0, 2), 16) / 255,
    parseInt(h.slice(2, 4), 16) / 255,
    parseInt(h.slice(4, 6), 16) / 255,
  ]
}
export type Pulse = {
  x: number
  y: number
  age: number
  maxAge: number
  type: number
  kind: 0 | 1 // 0 = mitosis bloom, 1 = feeding spark
}
const MAX_PULSES = 96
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
        // Rosettes: spinning multi-petal flowers & figure-eight dividing blooms
        return same ? 0.5 : next ? 0.62 : prev ? 0.12 : d === 2 ? -0.34 : d === 3 ? 0.3 : -0.28
      case 2:
        // Swarm: autonomous self-propelled flocks & darting micro-creatures
        return same ? 0.62 : next ? 0.76 : d === 2 ? -0.44 : prev ? -0.46 : -0.18
      case 3:
        // Cyclones: interlocking swirling currents & dense eddies
        return same ? 0.36 : next ? 0.78 : prev ? -0.54 : d === 2 ? 0.16 : -0.12
      case 4:
        // Ribbons: fast darting comet-schools & rainbow streams
        return same ? 0.78 : next ? 0.94 : prev ? -0.68 : d === 2 ? -0.52 : -0.22
      case 5:
        // Helix: 8-species kaleidoscope of twisting spirals & weaving chains
        return same ? 0.55 : next ? 0.85 : d === 2 ? -0.35 : prev ? -0.45 : d === 4 ? 0.36 : -0.2
      default:
        return Math.round((rand() * 1.45 - (same ? 0.5 : 0.76)) * 100) / 100
    }
  })
}
const presetForms: Form[][] = [
  ['amoeba', 'flagellate', 'cell', 'capsule', 'amoeba', 'spore', 'ring', 'diatom'],
  ['diatom', 'amoeba', 'spore', 'ring', 'cell', 'flagellate', 'capsule', 'orb'],
  ['flagellate', 'capsule', 'spore', 'flagellate', 'cell', 'ring', 'amoeba', 'diatom'],
  ['flagellate', 'amoeba', 'capsule', 'ring', 'cell', 'spore', 'diatom', 'orb'],
  ['capsule', 'cell', 'capsule', 'flagellate', 'ring', 'spore', 'amoeba', 'diatom'],
  ['capsule', 'flagellate', 'amoeba', 'ring', 'spore', 'cell', 'diatom', 'capsule'],
]
const presetSizes: number[][] = [
  [1.4, 0.92, 1.2, 0.82, 1.48, 0.76, 1.08, 0.94],
  [1.22, 1.32, 0.78, 1.04, 1.12, 0.88, 0.84, 0.76],
  [1.05, 0.88, 0.74, 1.12, 1.22, 0.92, 1.3, 0.85],
  [1.05, 1.32, 0.88, 1.0, 1.16, 0.76, 1.2, 0.85],
  [1.0, 1.18, 0.92, 1.06, 1.04, 0.76, 1.24, 1.1],
  [0.9, 1.0, 1.34, 1.02, 0.76, 1.18, 1.16, 0.88],
]
export function ecologyPreset(p: number, seed: number) {
  const rand = generator(seed + 193)
  if (p >= 0 && p < 6) {
    return {
      ecology: true,
      metabolism: [42, 38, 46, 48, 40, 44][p],
      feeding: [68, 66, 76, 78, 64, 72][p],
      mutation: [35, 38, 30, 32, 28, 42][p],
    }
  }
  return {
    ecology: true,
    metabolism: Math.round(28 + rand() * 34),
    feeding: Math.round(45 + rand() * 40),
    mutation: Math.round(18 + rand() * 34),
  }
}
export function morphology(p: number, seed: number): { speciesSizes: number[]; speciesForms: Form[] } {
  if (p >= 0 && p < presetForms.length) {
    return {
      speciesSizes: [...presetSizes[p]],
      speciesForms: [...presetForms[p]],
    }
  }
  const rand = generator(seed + 97)
  return {
    speciesSizes: Array.from({ length: 8 }, () => Math.round((0.65 + rand() * 0.9) * 20) / 20),
    speciesForms: Array.from({ length: 8 }, () => forms[Math.floor(rand() * forms.length)]),
  }
}
export function uniformMorphology(): { speciesSizes: number[]; speciesForms: Form[] } {
  return {
    speciesSizes: Array(8).fill(1),
    speciesForms: Array(8).fill('orb'),
  }
}

export function fieldPreset(p: number, seed: number) {
  const rand = generator(seed + 311)
  if (p >= 0 && p < 6) {
    return {
      field: true,
      fieldStrength: [55, 50, 60, 62, 54, 58][p],
      fieldPheromone: [48, 44, 56, 62, 58, 52][p],
      fieldOpacity: [56, 48, 52, 58, 54, 50][p],
    }
  }
  return {
    field: true,
    fieldStrength: Math.round(35 + rand() * 40),
    fieldPheromone: Math.round(30 + rand() * 40),
    fieldOpacity: Math.round(42 + rand() * 26),
  }
}
export function preset(p = 0, seed = 4857): Config {
  const species = [6, 7, 6, 6, 6, 8][p] ?? 3 + (seed % 5)
  const { speciesSizes, speciesForms } = morphology(p, seed)
  const eco = ecologyPreset(p, seed)
  const fld = fieldPreset(p, seed)
  return {
    preset: p,
    seed,
    count: [3600, 4200, 4200, 3800, 4000, 4200][p] ?? 3200,
    range: [54, 64, 52, 68, 52, 58][p] ?? 60,
    species,
    friction: [18, 16, 14, 12, 10, 12][p] ?? 15,
    matrix: rules(p, species, seed),
    trails: [26, 22, 24, 34, 26, 28][p] ?? 26,
    palette: 'Spectrum',
    size: [108, 108, 106, 108, 106, 106][p] ?? 108,
    grid: false,
    wrap: true,
    speciesSizes,
    speciesForms,
    nuclei: true,
    sizePhysics: true,
    ...eco,
    ...fld,
  }
}
export type EcologySnapshot = {
  energy: number[]
  geneSize: number[]
  birth: number[]
  rng: number
  baseCount: number
  births: number
  deaths: number
  feeds: number
  history: number[][]
}
export type FieldSnapshot = {
  nutrient: number[]
  pheroR: number[]
  pheroG: number[]
  pheroB: number[]
}
export type Snapshot = {
  config: Config
  ticks: number
  width: number
  height: number
  particles: number[]
  ecology?: EcologySnapshot
  field?: FieldSnapshot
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
  energy = new Float32Array(MAX)
  geneSize = new Float32Array(MAX)
  birth = new Float32Array(MAX)
  speciesCounts = new Uint16Array(8)
  nutrient = new Float32Array(FIELD_LEN)
  pheroR = new Float32Array(FIELD_LEN)
  pheroG = new Float32Array(FIELD_LEN)
  pheroB = new Float32Array(FIELD_LEN)
  private nutrientNext = new Float32Array(FIELD_LEN)
  private pheroRNext = new Float32Array(FIELD_LEN)
  private pheroGNext = new Float32Array(FIELD_LEN)
  private pheroBNext = new Float32Array(FIELD_LEN)
  private palRgb: [number, number, number][] = palettes.Spectrum.map(hexToUnitRgb)
  private palKey: Palette = 'Spectrum'
  pulses: Pulse[] = []
  history: number[][] = []
  births = 0
  deaths = 0
  feeds = 0
  private baseCount = 3600
  private rng = 1
  private neighbors = new Uint16Array(MAX)
  private fx = new Float32Array(MAX)
  private fy = new Float32Array(MAX)
  private head = new Int32Array(4096)
  private next = new Int32Array(MAX)
  private pairCore = new Float32Array(64)
  private pairInvCore = new Float32Array(64)
  private pairFalloff = new Float32Array(64)
  private speciesBonus = new Float32Array(8)
  ticks = 0
  pointer: { x: number; y: number; tool: Tool } | null = null
  constructor(c: Config) {
    this.config = c
    this.restart()
  }
  private rand() {
    this.rng = (Math.imul(this.rng, 1664525) + 1013904223) >>> 0
    return this.rng / 4294967296
  }
  private emitPulse(x: number, y: number, type: number, kind: 0 | 1) {
    if (this.pulses.length >= MAX_PULSES) this.pulses.shift()
    this.pulses.push({ x, y, age: 0, maxAge: kind === 0 ? 28 : 16, type, kind })
  }
  private recount() {
    this.speciesCounts.fill(0)
    const count = this.config.count
    for (let i = 0; i < count; i++) this.speciesCounts[this.type[i]]++
  }
  private recordHistory() {
    const sample = Array.from(this.speciesCounts)
    this.history.push(sample)
    if (this.history.length > HISTORY_LEN) this.history.shift()
  }
  boostVitality() {
    const count = this.config.count
    for (let i = 0; i < count; i++) {
      this.energy[i] = Math.min(1.25, this.energy[i] + 0.34)
      if (i % 45 === 0) this.emitPulse(this.x[i], this.y[i], this.type[i], 0)
    }
  }
  clearField() {
    this.nutrient.fill(0)
    this.pheroR.fill(0)
    this.pheroG.fill(0)
    this.pheroB.fill(0)
  }
  paintBloom(wx: number, wy: number, radiusCells = 5.5, amount = 0.72) {
    const gx = (wx / this.width) * FIELD_W
    const gy = (wy / this.height) * FIELD_H
    const r = Math.ceil(radiusCells)
    const r2 = radiusCells * radiusCells
    const loop = this.config.wrap
    for (let dy = -r; dy <= r; dy++) {
      let cy = Math.floor(gy) + dy
      if (loop) cy = (cy + FIELD_H) % FIELD_H
      else if (cy < 0 || cy >= FIELD_H) continue
      const row = cy * FIELD_W
      for (let dx = -r; dx <= r; dx++) {
        const d2 = dx * dx + dy * dy
        if (d2 > r2) continue
        let cx = Math.floor(gx) + dx
        if (loop) cx = (cx + FIELD_W) % FIELD_W
        else if (cx < 0 || cx >= FIELD_W) continue
        const fall = 1 - Math.sqrt(d2) / radiusCells
        const idx = row + cx
        this.nutrient[idx] = Math.min(1, this.nutrient[idx] + amount * fall * fall)
      }
    }
  }
  seedBlooms(count = 5, useSimRng = false) {
    for (let i = 0; i < count; i++) {
      const rx = useSimRng ? this.rand() : Math.random()
      const ry = useSimRng ? this.rand() : Math.random()
      const rr = useSimRng ? this.rand() : Math.random()
      this.paintBloom((0.12 + rx * 0.76) * this.width, (0.14 + ry * 0.72) * this.height, 4.5 + rr * 3.5, 0.78)
    }
  }
  private diffuseField() {
    const {
      nutrient,
      nutrientNext,
      pheroR,
      pheroRNext,
      pheroG,
      pheroGNext,
      pheroB,
      pheroBNext,
    } = this
    const loop = this.config.wrap
    for (let y = 0; y < FIELD_H; y++) {
      const yU = y > 0 ? y - 1 : loop ? FIELD_H - 1 : 0
      const yD = y < FIELD_H - 1 ? y + 1 : loop ? 0 : FIELD_H - 1
      const row = y * FIELD_W
      const rowU = yU * FIELD_W
      const rowD = yD * FIELD_W
      for (let x = 0; x < FIELD_W; x++) {
        const xL = x > 0 ? x - 1 : loop ? FIELD_W - 1 : 0
        const xR = x < FIELD_W - 1 ? x + 1 : loop ? 0 : FIELD_W - 1
        const i = row + x
        const l = row + xL
        const r = row + xR
        const u = rowU + x
        const d = rowD + x
        nutrientNext[i] =
          (nutrient[i] * 0.68 + (nutrient[l] + nutrient[r] + nutrient[u] + nutrient[d]) * 0.08) *
          0.9965
        pheroRNext[i] =
          (pheroR[i] * 0.56 + (pheroR[l] + pheroR[r] + pheroR[u] + pheroR[d]) * 0.11) * 0.948
        pheroGNext[i] =
          (pheroG[i] * 0.56 + (pheroG[l] + pheroG[r] + pheroG[u] + pheroG[d]) * 0.11) * 0.948
        pheroBNext[i] =
          (pheroB[i] * 0.56 + (pheroB[l] + pheroB[r] + pheroB[u] + pheroB[d]) * 0.11) * 0.948
      }
    }
    this.nutrient = nutrientNext
    this.nutrientNext = nutrient
    this.pheroR = pheroRNext
    this.pheroRNext = pheroR
    this.pheroG = pheroGNext
    this.pheroGNext = pheroG
    this.pheroB = pheroBNext
    this.pheroBNext = pheroB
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
    const energy = []
    const geneSize = []
    const birth = []
    for (let i = 0; i < this.config.count; i++) {
      particles.push(this.x[i], this.y[i], this.vx[i], this.vy[i], this.type[i])
      energy.push(this.energy[i])
      geneSize.push(this.geneSize[i])
      birth.push(this.birth[i])
    }
    return {
      config: structuredClone(this.config),
      ticks: this.ticks,
      width: this.width,
      height: this.height,
      particles,
      ecology: {
        energy,
        geneSize,
        birth,
        rng: this.rng,
        baseCount: this.baseCount,
        births: this.births,
        deaths: this.deaths,
        feeds: this.feeds,
        history: this.history.map((h) => [...h]),
      },
      field: {
        nutrient: Array.from(this.nutrient),
        pheroR: Array.from(this.pheroR),
        pheroG: Array.from(this.pheroG),
        pheroB: Array.from(this.pheroB),
      },
    }
  }
  restore(s: Snapshot) {
    const cfg = structuredClone(s.config)
    this.config = {
      ...cfg,
      speciesSizes: cfg.speciesSizes?.length === 8 ? cfg.speciesSizes : Array(8).fill(1),
      speciesForms: cfg.speciesForms?.length === 8 ? cfg.speciesForms : Array(8).fill('orb'),
      nuclei: cfg.nuclei ?? false,
      sizePhysics: cfg.sizePhysics ?? false,
      ecology: cfg.ecology ?? false,
      metabolism: cfg.metabolism ?? 42,
      feeding: cfg.feeding ?? 68,
      mutation: cfg.mutation ?? 35,
      field: cfg.field ?? false,
      fieldStrength: cfg.fieldStrength ?? 55,
      fieldPheromone: cfg.fieldPheromone ?? 48,
      fieldOpacity: cfg.fieldOpacity ?? 56,
    }
    this.ticks = s.ticks
    this.pulses = []
    if (this.palKey !== this.config.palette) {
      this.palKey = this.config.palette
      this.palRgb = palettes[this.palKey].map(hexToUnitRgb)
    }
    const eco = s.ecology
    for (let i = 0; i < this.config.count; i++) {
      this.x[i] = (s.particles[i * 5] * this.width) / s.width
      this.y[i] = (s.particles[i * 5 + 1] * this.height) / s.height
      this.vx[i] = s.particles[i * 5 + 2]
      this.vy[i] = s.particles[i * 5 + 3]
      this.type[i] = s.particles[i * 5 + 4]
      this.energy[i] = eco?.energy[i] ?? 0.72
      this.geneSize[i] = eco?.geneSize[i] ?? 1
      this.birth[i] = eco?.birth[i] ?? 0
    }
    if (s.field && s.field.nutrient.length === FIELD_LEN) {
      this.nutrient.set(s.field.nutrient)
      this.pheroR.set(s.field.pheroR)
      this.pheroG.set(s.field.pheroG)
      this.pheroB.set(s.field.pheroB)
    } else {
      this.clearField()
    }
    this.rng = eco?.rng ?? ((cfg.seed ^ 0x9e3779b9) >>> 0 || 1)
    this.baseCount = eco?.baseCount ?? Math.max(400, this.config.count)
    this.births = eco?.births ?? 0
    this.deaths = eco?.deaths ?? 0
    this.feeds = eco?.feeds ?? 0
    this.recount()
    this.history = eco?.history?.length ? eco.history.map((h) => [...h]) : []
    if (!this.history.length) this.recordHistory()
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
      if ((p === 0 || p === 1 || p === 2 || p === 3) && rand() < 0.82) {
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
      }
      this.x[i] = wrap(x, this.width)
      this.y[i] = wrap(y, this.height)
      this.vx[i] = Math.cos(angle)
      this.vy[i] = Math.sin(angle)
      this.type[i] = t
      this.energy[i] = 0.56 + rand() * 0.42
      this.geneSize[i] = 0.9 + rand() * 0.2
      this.birth[i] = 0
    }
    this.rng = ((seed ^ 0x9e3779b9) >>> 0) || 1
    this.baseCount = Math.max(400, count)
    this.births = 0
    this.deaths = 0
    this.feeds = 0
    this.pulses = []
    this.history = []
    this.clearField()
    if (this.config.field) this.seedBlooms(6, true)
    this.recount()
    this.recordHistory()
  }
  setConfig(c: Config) {
    const prev = this.config
    if (c.palette !== this.palKey) {
      this.palKey = c.palette
      this.palRgb = palettes[this.palKey].map(hexToUnitRgb)
    }
    if (c.field && !prev.field) this.seedBlooms(5, false)
    if (c.count !== prev.count) this.baseCount = Math.max(400, c.count)
    for (let i = 0; i < c.count; i++) {
      if (i >= prev.count) {
        this.x[i] = Math.random() * this.width
        this.y[i] = Math.random() * this.height
        this.vx[i] = this.vy[i] = 0
        this.type[i] = i % c.species
        this.energy[i] = 0.65 + Math.random() * 0.3
        this.geneSize[i] = 0.92 + Math.random() * 0.16
        this.birth[i] = 0.6
      } else if (c.species !== prev.species) {
        if (this.type[i] >= c.species || (c.species > prev.species && i % c.species >= prev.species))
          this.type[i] = i % c.species
      }
    }
    this.config = c
    this.recount()
  }
  brush(tool: Tool, x: number, y: number, species: number) {
    const c = this.config
    let count = c.count
    if (tool === 'Feed') {
      this.paintBloom(x, y, 5.5, 0.55)
      return
    }
    if (tool === 'Seed') {
      for (let i = 0; i < 12 && count < MAX; i++, count++) {
        this.x[count] = clamp(x + Math.random() * 64 - 32, 0, this.width - 0.01)
        this.y[count] = clamp(y + Math.random() * 64 - 32, 0, this.height - 0.01)
        this.vx[count] = this.vy[count] = 0
        this.type[count] = species
        this.energy[count] = 0.78 + Math.random() * 0.2
        this.geneSize[count] = 0.94 + Math.random() * 0.12
        this.birth[count] = 0.9
        if (i % 4 === 0) this.emitPulse(this.x[count], this.y[count], species, 0)
      }
    } else if (tool === 'Erase') {
      for (let i = count - 1; i >= 0; i--) {
        if ((this.x[i] - x) ** 2 + (this.y[i] - y) ** 2 < 54 ** 2) {
          count--
          for (const arr of [
            this.x,
            this.y,
            this.vx,
            this.vy,
            this.type,
            this.energy,
            this.geneSize,
            this.birth,
          ])
            arr[i] = arr[count]
        }
      }
    }
    this.config = { ...c, count }
    this.recount()
  }
  step() {
    const {
      x,
      y,
      vx,
      vy,
      fx,
      fy,
      type,
      energy,
      geneSize,
      birth,
      neighbors,
      speciesCounts,
      speciesBonus,
      width: w,
      height: h,
      next,
      head,
      config: c,
    } = this
    let count = c.count
    const { range: r, matrix: m, species: n, wrap: loop, preset: p, ecology } = c
    const cols = Math.max(3, Math.floor(w / r)),
      rows = Math.max(3, Math.floor(h / r))
    if (cols * rows > head.length) this.head = new Int32Array(cols * rows)
    const cells = this.head
    cells.fill(-1, 0, cols * rows)
    const spin = [0.085, -0.21, 0.025, 0.24, 0.02, 0.18][p] ?? 0
    const core = [11.5, 11.6, 11.2, 11.5, 11.6, 11.5][p] ?? 11.5
    const strength = Math.min(1.5, 62 / r)
    const forceScale = 0.092 * strength
    const { pairCore, pairInvCore, pairFalloff } = this
    const sizes = c.speciesSizes
    const useSize = c.sizePhysics && sizes?.length === 8
    for (let a = 0; a < n; a++) {
      for (let b = 0; b < n; b++) {
        const scale = useSize ? 0.5 * (sizes[a] + sizes[b]) : 1
        const pc = Math.min(r * 0.72, core * scale)
        const idx = (a << 3) + b
        pairCore[idx] = pc
        pairInvCore[idx] = 1 / pc
        pairFalloff[idx] = 2 / (r - pc)
      }
    }
    const r2 = r * r
    const feedActive = !!ecology && (c.feeding ?? 0) > 0
    const feedRangeSq = (r * 0.58) ** 2
    const feedRate = ((c.feeding ?? 0) / 100) * 0.0028
    const fieldOn = !!c.field
    const chemotaxis = fieldOn ? ((c.fieldStrength ?? 55) / 100) * 0.28 : 0
    const pheroDeposit = fieldOn ? ((c.fieldPheromone ?? 48) / 100) * 0.022 : 0
    const { nutrient, pheroR, pheroG, pheroB, palRgb } = this
    if (ecology) neighbors.fill(0, 0, count)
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
            if (dd >= r2 || dd < 0.000001) continue
            const d = Math.sqrt(dd),
              b = type[j]
            let fa,
              fb,
              turn = 0
            const ab = (a << 3) + b
            const pc = pairCore[ab]
            if (d < pc) {
              fa = fb = 2.6 * (pairInvCore[ab] - 1 / d)
            } else {
              const falloff = ((1 - Math.abs((d - pc) * pairFalloff[ab] - 1)) * forceScale) / d
              fa = m[a * n + b] * falloff
              fb = m[b * n + a] * falloff
              turn = spin * falloff
            }
            if (ecology) {
              neighbors[i]++
              neighbors[j]++
              if (feedActive && dd < feedRangeSq && a !== b) {
                const mab = m[a * n + b]
                const mba = m[b * n + a]
                if (mab > 0.14 && mba < -0.02) {
                  const delta = feedRate * (mab - mba) * 0.5
                  energy[i] += delta * 1.1
                  energy[j] -= delta * 0.62
                  if (energy[i] > 0.88 && this.rand() < 0.014) {
                    this.feeds++
                    this.emitPulse(xi, yi, a, 1)
                  }
                } else if (mba > 0.14 && mab < -0.02) {
                  const delta = feedRate * (mba - mab) * 0.5
                  energy[j] += delta * 1.1
                  energy[i] -= delta * 0.62
                  if (energy[j] > 0.88 && this.rand() < 0.014) {
                    this.feeds++
                    this.emitPulse(x[j], y[j], b, 1)
                  }
                } else if (mab > 0.08 && mba > 0.08) {
                  const avg = (energy[i] + energy[j]) * 0.5
                  energy[i] += (avg - energy[i]) * 0.02 + feedRate * 0.12
                  energy[j] += (avg - energy[j]) * 0.02 + feedRate * 0.12
                }
              }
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
    const invWField = FIELD_W / w
    const invHField = FIELD_H / h
    for (let i = 0; i < count; i++) {
      if (fieldOn) {
        const fxIdx = Math.min(FIELD_W - 1, Math.max(0, Math.floor(x[i] * invWField)))
        const fyIdx = Math.min(FIELD_H - 1, Math.max(0, Math.floor(y[i] * invHField)))
        const fCell = fyIdx * FIELD_W + fxIdx
        if (chemotaxis > 0) {
          const xL = fxIdx > 0 ? fxIdx - 1 : loop ? FIELD_W - 1 : 0
          const xR = fxIdx < FIELD_W - 1 ? fxIdx + 1 : loop ? 0 : FIELD_W - 1
          const yU = fyIdx > 0 ? fyIdx - 1 : loop ? FIELD_H - 1 : 0
          const yD = fyIdx < FIELD_H - 1 ? fyIdx + 1 : loop ? 0 : FIELD_H - 1
          const gx = nutrient[fyIdx * FIELD_W + xR] - nutrient[fyIdx * FIELD_W + xL]
          const gy = nutrient[yD * FIELD_W + fxIdx] - nutrient[yU * FIELD_W + fxIdx]
          fx[i] += gx * chemotaxis
          fy[i] += gy * chemotaxis
        }
        const nVal = nutrient[fCell]
        if (nVal > 0.035) {
          const drink = Math.min(nVal, 0.0028)
          nutrient[fCell] = nVal - drink
          if (ecology) energy[i] = Math.min(1.25, energy[i] + drink * 1.4)
        }
        if (pheroDeposit > 0) {
          const rgb = palRgb[type[i]]
          pheroR[fCell] = Math.min(1, pheroR[fCell] + rgb[0] * pheroDeposit)
          pheroG[fCell] = Math.min(1, pheroG[fCell] + rgb[1] * pheroDeposit)
          pheroB[fCell] = Math.min(1, pheroB[fCell] + rgb[2] * pheroDeposit)
        }
      }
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
      if (birth[i] > 0) birth[i] = Math.max(0, birth[i] - 0.036)
    }
    // Ecology pass: nutrient uptake, basal metabolism, starvation, and mitosis.
    if (ecology) {
      speciesCounts.fill(0)
      for (let i = 0; i < count; i++) speciesCounts[type[i]]++
      const target = Math.max(400, Math.min(MAX - 400, this.baseCount))
      const load = count / target
      const idealShare = target / Math.max(1, n)
      for (let t = 0; t < n; t++) {
        speciesBonus[t] = clamp(1.42 - (speciesCounts[t] / Math.max(1, idealShare)) * 0.42, 0.68, 1.65)
      }
      const metabRate = 0.00042 + ((c.metabolism ?? 42) / 100) * 0.00145
      const uptakeBase = metabRate * 1.24
      const mutAmp = ((c.mutation ?? 35) / 100) * 0.22
      const globalRoom = clamp(1.62 - load * 0.68, 0.26, 1.55)
      const minCount = Math.max(8, n * 3)
      let bornThisTick = 0
      for (let i = count - 1; i >= 0; i--) {
        const a = type[i]
        const localRoom = clamp(1.22 - neighbors[i] / 62, 0.36, 1.25)
        const en = clamp(
          energy[i] +
            uptakeBase * localRoom * globalRoom * speciesBonus[a] -
            metabRate * (0.85 + 0.15 * geneSize[i]),
          0,
          1.25,
        )
        energy[i] = en
        if (en <= 0.02 && count > minCount) {
          count--
          speciesCounts[a]--
          if (i !== count) {
            x[i] = x[count]
            y[i] = y[count]
            vx[i] = vx[count]
            vy[i] = vy[count]
            type[i] = type[count]
            energy[i] = energy[count]
            geneSize[i] = geneSize[count]
            birth[i] = birth[count]
            neighbors[i] = neighbors[count]
          }
          this.deaths++
          continue
        }
        if (
          en >= 1.05 &&
          birth[i] <= 0 &&
          count < MAX &&
          neighbors[i] < 28 &&
          bornThisTick < 14 &&
          this.rand() < 0.25
        ) {
          const ang = this.rand() * TAU
          const sep = 4.2 + geneSize[i] * 2.4
          const nx = Math.cos(ang),
            ny = Math.sin(ang)
          let dx = x[i] + nx * sep,
            dy = y[i] + ny * sep
          if (loop) {
            dx = wrap(dx, w)
            dy = wrap(dy, h)
          } else {
            dx = clamp(dx, 0, w - 0.01)
            dy = clamp(dy, 0, h - 0.01)
          }
          energy[i] = 0.56
          birth[i] = 1
          vx[i] -= nx * 0.32
          vy[i] -= ny * 0.32
          x[count] = dx
          y[count] = dy
          vx[count] = vx[i] + nx * 0.72
          vy[count] = vy[i] + ny * 0.72
          type[count] = a
          energy[count] = 0.54
          birth[count] = 1
          geneSize[count] = clamp(geneSize[i] * (1 + (this.rand() - 0.5) * 2 * mutAmp), 0.68, 1.48)
          neighbors[count] = neighbors[i]
          speciesCounts[a]++
          this.emitPulse((x[i] + dx) * 0.5, (y[i] + dy) * 0.5, a, 0)
          count++
          this.births++
          bornThisTick++
        }
      }
      c.count = count
    }
    // Diffuse nutrient & pheromone field every other tick for speed & smoothness.
    if (fieldOn) {
      if ((this.ticks & 1) === 0) this.diffuseField()
      if (this.ticks % 96 === 0) {
        const bx = (0.1 + this.rand() * 0.8) * w
        const by = (0.12 + this.rand() * 0.76) * h
        this.paintBloom(bx, by, 4 + this.rand() * 3, 0.65)
      }
    }
    // Advance visual pulses (swap-remove avoids array shifting).
    for (let i = this.pulses.length - 1; i >= 0; i--) {
      const pulse = this.pulses[i]
      pulse.age++
      if (pulse.age >= pulse.maxAge) {
        const last = this.pulses.length - 1
        if (i !== last) this.pulses[i] = this.pulses[last]
        this.pulses.pop()
      }
    }
    this.ticks++
    if (this.ticks % 16 === 0) {
      if (!ecology) this.recount()
      this.recordHistory()
    }
  }
}

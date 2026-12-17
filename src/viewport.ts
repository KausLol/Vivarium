import { World, palettes } from './simulation'

const black = '#090a0c'
export class Viewport {
  world: World
  canvas: HTMLCanvasElement
  ctx: CanvasRenderingContext2D
  zoom = 1
  left = 0
  top = 0
  dirty = true
  constructor(canvas: HTMLCanvasElement, world: World) {
    this.canvas = canvas
    this.ctx = canvas.getContext('2d', { alpha: false })!
    this.world = world
    this.resize()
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
    const scale = (width / w.width) * z
    const { count, palette, species, size, trails, grid } = w.config
    const colors = palettes[palette]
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
    const radius = ((2.7 * size) / 100) * scale
    for (let t = 0; t < species; t++) {
      ctx.fillStyle = colors[t]
      ctx.beginPath()
      for (let i = 0; i < count; i++) {
        if (w.type[i] !== t) continue
        const x = (w.x[i] - this.left) * scale,
          y = (w.y[i] - this.top) * scale
        if (x < -radius || y < -radius || x > width + radius || y > height + radius) continue
        const r = Math.max(0.85, radius * (0.72 + ((i * 37) % 101) * 0.005))
        ctx.moveTo(x + r, y)
        ctx.arc(x, y, r, 0, Math.PI * 2)
      }
      ctx.fill()
    }
  }
}

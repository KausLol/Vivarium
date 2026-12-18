import { useEffect, useRef, useState, type PointerEvent } from 'react'
import { createRoot } from 'react-dom/client'
import {
  BookOpen,
  Folder,
  Save,
  Camera,
  Maximize,
  Minimize,
  Hand,
  Magnet,
  MoveDiagonal2,
  SprayCan,
  Eraser,
  Minus,
  Plus,
  Pause,
  Play,
  StepForward,
  RotateCcw,
  Shuffle,
  Grid3X3,
  Dna,
  SlidersHorizontal,
  Trash2,
  ArrowUpRight,
  LoaderPinwheel,
} from 'lucide-react'
import '@fontsource/ibm-plex-mono/latin-500.css'
import './style.css'
import {
  World,
  preset,
  names,
  rules,
  palettes,
  MAX,
  RATE,
  type Config,
  type Tool,
  type Snapshot,
} from './simulation'
import { Viewport } from './viewport'
import { Dialog, Display, Guide, Matrix, Morphology, Glyph, Slider } from './controls'

const tools = [
  ['Move', Hand, 'Pan when zoomed in'],
  ['Attract', Magnet, 'Pull particles closer'],
  ['Repel', MoveDiagonal2, 'Push particles away'],
  ['Swirl', LoaderPinwheel, 'Stir particles'],
  ['Seed', SprayCan, 'Add particles'],
  ['Erase', Eraser, 'Remove particles'],
] as const
const dialogs = {
  guide: 'Field guide',
  library: 'My worlds',
  save: 'Save world',
  matrix: 'Interaction matrix',
  morphology: 'Species forms',
  display: 'Display settings',
}
const formatTime = (seconds: number) =>
  [Math.floor(seconds / 3600), Math.floor(seconds / 60) % 60, Math.floor(seconds) % 60]
    .map((t) => String(t).padStart(2, '0'))
    .join(':')
const keyPrefix = 'vivarium:1:'
type Saved = { id: string; name: string; data: Snapshot }
function readLibrary(): Saved[] {
  return Object.keys(localStorage)
    .filter((k) => k.startsWith(keyPrefix))
    .sort()
    .reverse()
    .map((k) => JSON.parse(localStorage.getItem(k)!))
}

function App() {
  const [world] = useState(() => new World(preset()))
  const [c, setConfig] = useState(world.config)
  const [modal, show] = useState<keyof typeof dialogs | null>(null)
  const [paused, pause] = useState(false)
  const [speed, setSpeed] = useState(1)
  const [tool, selectTool] = useState<Tool>('Attract')
  const [brush, setBrush] = useState(0)
  const [zoom, setZoom] = useState(1)
  const [full, expand] = useState(false)
  const [message, toast] = useState('')
  const [saved, library] = useState<Saved[]>([])
  const [name, rename] = useState('')
  const [error, setError] = useState('')
  const [deleting, confirmDelete] = useState('')
  const [stats, setStats] = useState({ fps: 0, time: 0 })
  const canvas = useRef<HTMLCanvasElement>(null)
  const view = useRef<Viewport | null>(null)
  const drag = useRef<{ x: number; y: number; pan: boolean; id: number } | null>(null)
  const timer = useRef(0)
  const playback = useRef({ paused, speed })
  playback.current = { paused: paused || modal === 'save' || modal === 'library', speed }
  const currentName = names[c.preset] ?? 'Random'
  const seedType = brush % c.species

  useEffect(() => {
    const v = new Viewport(canvas.current!, world)
    view.current = v
    world.restart()
    const observer = new ResizeObserver(() => v.resize())
    observer.observe(v.canvas)
    let frame = 0,
      then = performance.now(),
      start = then,
      frames = 0,
      acc = 0
    const animate = (now: number) => {
      const { paused, speed } = playback.current
      const elapsed = Math.max(0, Math.min(80, now - then))
      then = now
      if (!paused) {
        acc = Math.min(acc + elapsed * speed, 150)
        const deadline = performance.now() + 15
        while (acc >= 1000 / RATE) {
          world.step()
          acc -= 1000 / RATE
          if (performance.now() >= deadline) break
        }
      }
      if (!paused || v.dirty) v.draw()
      frames++
      if (now - start > 500) {
        setStats({ fps: Math.round((1000 * frames) / (now - start)), time: world.ticks / RATE })
        start = now
        frames = 0
      }
      frame = requestAnimationFrame(animate)
    }
    frame = requestAnimationFrame(animate)
    const keyboard = (e: KeyboardEvent) => {
      if (document.querySelector('dialog[open]')) return
      if (e.key === 'Escape') expand(false)
      if (
        e.code === 'Space' &&
        !e.repeat &&
        !(e.target instanceof HTMLInputElement) &&
        !(e.target instanceof HTMLButtonElement && e.target.matches(':focus-visible'))
      ) {
        e.preventDefault()
        pause((x) => !x)
      }
    }
    window.addEventListener('keydown', keyboard)
    return () => {
      cancelAnimationFrame(frame)
      observer.disconnect()
      window.removeEventListener('keydown', keyboard)
    }
  }, [world])

  function notify(text: string) {
    toast(text)
    clearTimeout(timer.current)
    timer.current = window.setTimeout(() => toast(''), 2400)
  }
  function update(patch: Partial<Config>) {
    world.setConfig({ ...world.config, ...patch })
    setConfig(world.config)
    view.current!.dirty = true
  }
  function speciesChange(species: number) {
    const matrix = rules(c.preset, species, c.seed)
    for (let a = 0; a < Math.min(c.species, species); a++)
      for (let b = 0; b < Math.min(c.species, species); b++)
        matrix[a * species + b] = c.matrix[a * c.species + b]
    update({ species, matrix })
  }
  function scale(z: number) {
    view.current!.scale(z)
    setZoom(view.current!.zoom)
  }
  function restart(p?: number) {
    if (p !== undefined) {
      const next = preset(p, Math.floor(Math.random() * 2 ** 31))
      update({ ...next, palette: c.palette, size: c.size, grid: c.grid, wrap: c.wrap })
      setBrush(0)
      scale(1)
    }
    world.restart()
    view.current!.dirty = true
    setStats((s) => ({ ...s, time: 0 }))
  }
  function interact(e: PointerEvent<HTMLCanvasElement>) {
    const v = view.current!,
      d = drag.current
    if (!d || d.id !== e.pointerId) return
    const pos = v.position(e.clientX, e.clientY)
    if (d.pan) v.pan(e.clientX - d.x, e.clientY - d.y)
    else if (tool === 'Seed' || tool === 'Erase') {
      if (tool === 'Seed' && world.config.count === MAX) {
        notify('Particle limit reached')
        return
      }
      world.brush(tool, pos.x, pos.y, seedType)
      setConfig(world.config)
      v.dirty = true
    } else {
      world.pointer = { ...pos, tool }
      if (paused) {
        world.step()
        v.dirty = true
      }
    }
    d.x = e.clientX
    d.y = e.clientY
  }
  function save() {
    if (!name.trim()) return
    try {
      const id = keyPrefix + Date.now()
      localStorage.setItem(id, JSON.stringify({ name: name.trim(), id, data: world.snapshot() }))
      show(null)
      notify('World saved')
    } catch {
      setError('Could not save. Allow local storage or remove an older world to free space.')
    }
  }
  function openLibrary() {
    setError('')
    confirmDelete('')
    try {
      library(readLibrary())
    } catch {
      setError('Could not read your saved worlds in this browser.')
    }
    show('library')
  }
  function load(entry: Saved) {
    world.restore(entry.data)
    setConfig(world.config)
    scale(1)
    pause(false)
    setStats((s) => ({ ...s, time: world.ticks / RATE }))
    show(null)
    notify('Loaded ' + entry.name)
  }
  function download() {
    const a = document.createElement('a')
    a.download = 'vivarium-' + currentName.toLowerCase() + '-' + world.ticks + '.png'
    a.href = canvas.current!.toDataURL()
    a.click()
  }
  return (
    <>
      <header>
        <div className="brand">
          <img src="/vivarium.svg" alt="" />
          <h1>Vivarium</h1>
        </div>
        <span className="tagline">Artificial Life Simulator</span>
        <nav>
          <button className="guide" onClick={() => show('guide')} aria-label="Field guide">
            <BookOpen />
            <span>Field guide</span>
          </button>
          <button onClick={openLibrary} aria-label="My worlds">
            <Folder />
            <span>My worlds</span>
          </button>
          <button
            className="solid"
            onClick={() => {
              setError('')
              rename(
                currentName +
                  ' ' +
                  new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
              )
              show('save')
            }}
            aria-label="Save world"
          >
            <Save />
            <span>Save world</span>
          </button>
        </nav>
      </header>
      <main>
        <section className={'lab' + (full ? ' expanded' : '')} aria-label="Simulation">
          <div className="stage">
            <canvas
              ref={canvas}
              aria-label="Interactive artificial life simulation"
              style={{ cursor: tool === 'Move' ? 'grab' : 'crosshair' }}
              onContextMenu={(e) => e.preventDefault()}
              onPointerDown={(e) => {
                if (drag.current) return
                e.currentTarget.setPointerCapture(e.pointerId)
                const pan = e.button === 2 || tool === 'Move'
                if (pan && zoom === 1) notify('Zoom in to pan')
                drag.current = { pan, x: e.clientX, y: e.clientY, id: e.pointerId }
                interact(e)
              }}
              onPointerMove={interact}
              onLostPointerCapture={(e) => {
                if (drag.current?.id === e.pointerId) {
                  drag.current = null
                  world.pointer = null
                }
              }}
            />
            <div className="status">
              <i className={paused ? 'stopped' : ''} />
              {paused ? 'Paused' : 'Running'}
              <span>{formatTime(stats.time)}</span>
              <span>{stats.fps || '–'} FPS</span>
            </div>
            <div className="hud capture">
              <button onClick={download} title="Download PNG" aria-label="Download PNG">
                <Camera />
              </button>
              <button
                onClick={() => expand(!full)}
                title={full ? 'Exit fullscreen' : 'Fullscreen'}
                aria-label={full ? 'Exit fullscreen' : 'Fullscreen'}
              >
                {full ? <Minimize /> : <Maximize />}
              </button>
            </div>
            <div className="hud tools">
              {tools.map(([key, Icon, label]) => (
                <button
                  key={key}
                  data-hint={key}
                  aria-label={key}
                  title={label}
                  aria-pressed={tool === key}
                  onClick={() => selectTool(key)}
                >
                  <Icon />
                </button>
              ))}
              {tool === 'Seed' && (
                <div className="swatches">
                  {palettes[c.palette].slice(0, c.species).map((color, i) => (
                    <button
                      key={color}
                      aria-label={'Seed species ' + (i + 1)}
                      aria-pressed={seedType === i}
                      onClick={() => setBrush(i)}
                    >
                      <i style={{ background: color }} />
                    </button>
                  ))}
                </div>
              )}
            </div>
            <div className="hud zoom">
              <button onClick={() => scale(zoom - 0.25)} aria-label="Zoom out" disabled={zoom <= 1}>
                <Minus />
              </button>
              <button onClick={() => scale(1)} aria-label="Reset zoom" title="Reset zoom">
                {Math.round(zoom * 100)}%
              </button>
              <button onClick={() => scale(zoom + 0.25)} aria-label="Zoom in" disabled={zoom >= 5}>
                <Plus />
              </button>
            </div>
            {message && (
              <div role="status" className="toast">
                {message}
              </div>
            )}
          </div>
          <div className="playback">
            <div className="transport">
              <button
                className="solid"
                onClick={() => pause(!paused)}
                title={paused ? 'Play (Space)' : 'Pause (Space)'}
                aria-label={paused ? 'Play' : 'Pause'}
              >
                {paused ? <Play fill="currentColor" /> : <Pause fill="currentColor" />}
              </button>
              <button
                title="Step forward"
                aria-label="Step forward"
                onClick={() => {
                  pause(true)
                  world.step()
                  view.current!.dirty = true
                  setStats({ ...stats, time: world.ticks / RATE })
                }}
              >
                <StepForward fill="currentColor" />
              </button>
              <button title="Restart" aria-label="Restart" onClick={() => restart()}>
                <RotateCcw />
              </button>
            </div>
            <div className="speeds">
              {[0.5, 1, 2, 4].map((value) => (
                <button key={value} aria-pressed={speed === value} onClick={() => setSpeed(value)}>
                  {value}×
                </button>
              ))}
            </div>
            <button className="primary random" aria-label="Randomize" onClick={() => restart(-1)}>
              <Shuffle />
              <span>Randomize</span>
            </button>
          </div>
        </section>
        <aside>
          <div className="presets">
            <h2>Ecosystem</h2>
            <div className="choices">
              {names.map((name, i) => (
                <button key={name} aria-pressed={i === c.preset} onClick={() => restart(i)}>
                  <Glyph index={i} />
                  {name}
                </button>
              ))}
            </div>
          </div>
          <div className="parameters">
            <h2>Parameters</h2>
            <Slider
              label="Particles"
              min={0}
              max={MAX}
              value={c.count}
              step={1}
              onChange={(count) => update({ count })}
            />
            <Slider label="Species" min={1} max={8} value={c.species} onChange={speciesChange}>
              <span className="dots">
                {palettes[c.palette].slice(0, c.species).map((color) => (
                  <i key={color} style={{ background: color }} />
                ))}
              </span>
            </Slider>
            <Slider
              label="Force radius"
              min={24}
              max={110}
              value={c.range}
              unit=" px"
              onChange={(range) => update({ range })}
            />
            <Slider
              label="Friction"
              min={0}
              max={60}
              value={c.friction}
              unit="%"
              onChange={(friction) => update({ friction })}
            />
            <Slider
              label="Motion trails"
              min={0}
              max={100}
              value={c.trails}
              unit="%"
              onChange={(trails) => update({ trails })}
            />
          </div>
          <button className="row" onClick={() => show('matrix')}>
            <Grid3X3 />
            Interaction matrix
            <ArrowUpRight />
          </button>
          <button className="row" onClick={() => show('morphology')}>
            <Dna />
            Species forms
            <ArrowUpRight />
          </button>
          <button className="row" onClick={() => show('display')}>
            <SlidersHorizontal />
            Display settings
            <ArrowUpRight />
          </button>
        </aside>
      </main>
      {modal && (
        <Dialog title={dialogs[modal]} close={() => show(null)}>
          {modal === 'matrix' && <Matrix c={c} update={update} />}
          {modal === 'morphology' && <Morphology c={c} update={update} />}
          {modal === 'display' && <Display c={c} update={update} />}
          {modal === 'guide' && <Guide />}
          {modal === 'save' && (
            <form
              onSubmit={(e) => {
                e.preventDefault()
                save()
              }}
            >
              <label>
                World name
                <input
                  autoFocus
                  required
                  maxLength={60}
                  value={name}
                  onChange={(e) => rename(e.target.value)}
                  onFocus={(e) => e.target.select()}
                />
              </label>
              <p>The particles, motion and rules will be saved in this browser.</p>
              <div className="actions">
                <button type="button" onClick={() => show(null)}>
                  Cancel
                </button>
                <button disabled={!name.trim()} className="primary">
                  <Save />
                  Save world
                </button>
              </div>
            </form>
          )}
          {modal === 'library' &&
            (saved.length ? (
              saved.map((entry) => (
                <div className="entry" key={entry.id}>
                  <div>
                    <strong>{entry.name}</strong>
                    <small>
                      {entry.data.config.count.toLocaleString()} particles ·{' '}
                      {formatTime(entry.data.ticks / RATE)}
                    </small>
                  </div>
                  {deleting === entry.id ? (
                    <>
                      <button aria-label="Cancel delete" onClick={() => confirmDelete('')}>
                        Cancel
                      </button>
                      <button
                        className="solid"
                        onClick={() => {
                          localStorage.removeItem(entry.id)
                          library(readLibrary())
                        }}
                      >
                        Delete
                      </button>
                    </>
                  ) : (
                    <>
                      <button onClick={() => load(entry)}>Load</button>
                      <button
                        aria-label={'Delete ' + entry.name}
                        onClick={() => confirmDelete(entry.id)}
                      >
                        <Trash2 />
                      </button>
                    </>
                  )}
                </div>
              ))
            ) : (
              <p>No saved worlds yet. Use Save world to keep a simulation in this browser.</p>
            ))}
          {error && <p role="alert">{error}</p>}
        </Dialog>
      )}
    </>
  )
}
createRoot(document.getElementById('root')!).render(<App />)

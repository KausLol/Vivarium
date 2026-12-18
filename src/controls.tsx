import { useEffect, useRef, useState, type ReactNode } from 'react'
import { X, Shuffle } from 'lucide-react'
import {
  type Config,
  type Form,
  type Palette,
  forms,
  formLabels,
  morphology,
  uniformMorphology,
  palettes,
  names,
  rules,
} from './simulation'

export function Glyph({ index: p }: { index: number }) {
  const sequence = (n: number) => Array.from({ length: n }, (_, i) => i)
  return (
    <svg
      className="glyph"
      viewBox="-22 -22 44 44"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.85"
      aria-hidden="true"
    >
      {p === 0 &&
        [
          [0, 0],
          [-9, -9],
          [5, -13],
          [13, -1],
          [7, 11],
          [-7, 12],
          [-14, 2],
        ].map(([x, y], i) => (
          <circle key={i} cx={x} cy={y} r={i === 0 ? 5 : 4.4} fill="currentColor" stroke="none" />
        ))}
      {p === 1 &&
        sequence(10).map((i) => (
          <path key={i} transform={'rotate(' + i * 36 + ')'} d="M2 -3Q18 -11 5 -19" strokeWidth="2.25" />
        ))}
      {p === 2 &&
        sequence(16).map((i) => (
          <rect
            key={i}
            x={(i % 4) * 9 - 15.8}
            y={Math.floor(i / 4) * 9 - 15.8}
            width="4.7"
            height="4.7"
            fill="currentColor"
            stroke="none"
          />
        ))}
      {p === 3 &&
        sequence(4).map((i) => (
          <path
            key={i}
            transform={'translate(0 ' + (i * 7 - 10.5) + ')'}
            d="M-19 0Q-10 -9 0 0T19 0"
            strokeWidth="2.5"
          />
        ))}
      {p === 4 && (
        <>
          {sequence(3).map((i) => (
            <ellipse key={i} rx="20" ry="7.2" transform={'rotate(' + i * 60 + ')'} />
          ))}
          <circle r="2" fill="currentColor" />
        </>
      )}
      {p === 5 &&
        sequence(8).map((i) => (
          <ellipse key={i} cx="0" cy="-10" rx="4.25" ry="9.5" transform={'rotate(' + i * 45 + ')'} />
        ))}
    </svg>
  )
}

type SliderProps = {
  label: string
  value: number
  min: number
  max: number
  step?: number
  onChange: (v: number) => void
  unit?: string
  children?: ReactNode
}
export function Slider({
  label,
  value,
  min,
  max,
  step = 1,
  onChange,
  unit = '',
  children,
}: SliderProps) {
  const pct = ((value - min) / (max - min)) * 100 + '%'
  return (
    <label className="slider">
      <span>
        {label}
        {children}
        <output>
          {value.toLocaleString('en-US')}
          {unit}
        </output>
      </span>
      <span className="track">
        <i style={{ width: pct }} />
        <input
          type="range"
          aria-label={label}
          min={min}
          max={max}
          step={step}
          value={value}
          onChange={(e) => onChange(+e.target.value)}
        />
      </span>
    </label>
  )
}

export function Dialog({
  title,
  close,
  children,
}: {
  title: string
  close: () => void
  children: ReactNode
}) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    ref.current?.showModal()
  }, [])
  return (
    <dialog
      ref={ref}
      onCancel={close}
      aria-labelledby="dialog-title"
      onClick={(e) => {
        if (e.target === ref.current) close()
      }}
    >
      <div>
        <div className="dialog-title">
          <h2 id="dialog-title">{title}</h2>
          <button aria-label="Close" onClick={close}>
            <X />
          </button>
        </div>
        <div className="dialog-body">{children}</div>
      </div>
    </dialog>
  )
}

type SettingsProps = { c: Config; update: (partial: Partial<Config>) => void }
export function Matrix({ c, update }: SettingsProps) {
  const [cell, select] = useState(0)
  const { species: n, matrix: m } = c
  const colors = palettes[c.palette].slice(0, n)
  const letter = (i: number) => String.fromCharCode(65 + i)
  const pair = (i: number) => letter(Math.floor(i / n)) + ' → ' + letter(i % n)
  function change(value: number) {
    const matrix = [...m]
    matrix[cell] = value / 100
    update({ matrix })
  }
  return (
    <>
      <p>
        Choose a cell to set how the row species responds to the column species. The reverse interaction
        has its own value.
      </p>
      <div className="matrix" style={{ gridTemplateColumns: '24px repeat(' + n + ',1fr)' }}>
        <span />
        {colors.map((color, i) => (
          <b key={i} style={{ background: color }}>
            {letter(i)}
          </b>
        ))}
        {colors.map((color, i) => (
          <div className="matrix-row" key={i}>
            <b style={{ background: color }}>{letter(i)}</b>
            {colors.map((_, j) => {
              const k = i * n + j,
                v = m[k]
              return (
                <button
                  key={j}
                  title={pair(k)}
                  aria-pressed={cell === k}
                  onClick={() => select(k)}
                  style={{
                    backgroundColor: v >= 0 ? 'rgba(31,76,255,' + v + ')' : 'rgba(0,0,0,' + -v + ')',
                    color: Math.abs(v) > 0.57 ? 'white' : 'black',
                  }}
                >
                  {Math.round(v * 100)}
                </button>
              )
            })}
          </div>
        ))}
      </div>
      <Slider
        label={pair(cell)}
        value={Math.round(m[cell] * 100)}
        min={-100}
        max={100}
        onChange={change}
      />
      <div className="ends">
        <span>Repel</span>
        <span>Neutral</span>
        <span>Attract</span>
      </div>
      <div className="actions">
        <button onClick={() => update({ matrix: rules(c.preset, n, c.seed) })}>Reset rules</button>
        <button className="primary" onClick={() => update({ matrix: rules(-1, n, Date.now()) })}>
          <Shuffle />
          Shuffle rules
        </button>
      </div>
    </>
  )
}
export function FormIcon({ form, scale = 1 }: { form: Form; scale?: number }) {
  return (
    <svg
      className="form-icon"
      viewBox="-16 -16 32 32"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      aria-hidden="true"
    >
      <g transform={`scale(${scale})`}>
        {form === 'orb' && <circle r="9.5" fill="currentColor" stroke="none" />}
        {form === 'cell' && (
          <>
            <circle r="9.5" fill="currentColor" fillOpacity="0.28" />
            <circle cx="-2" cy="-1.5" r="3" fill="currentColor" stroke="none" />
          </>
        )}
        {form === 'amoeba' && (
          <>
            <path
              d="M0,-10.5 C5.5,-10.5 7.5,-6 10,-2.5 C12,1 9,6 5,8.5 C1,11 -4.5,11 -7.5,7.5 C-11,4 -11.5,-2 -8.5,-6 C-6,-9.5 -3.5,-10.5 0,-10.5 Z"
              fill="currentColor"
              fillOpacity="0.28"
            />
            <circle cx="-1.5" cy="1" r="2.6" fill="currentColor" stroke="none" />
          </>
        )}
        {form === 'capsule' && (
          <rect
            x="-11"
            y="-5.5"
            width="22"
            height="11"
            rx="5.5"
            fill="currentColor"
            fillOpacity="0.28"
          />
        )}
        {form === 'flagellate' && (
          <>
            <path
              d="M9,0 C9,5.5 1,6 -9.5,0 C1,-6 9,-5.5 9,0 Z"
              fill="currentColor"
              fillOpacity="0.32"
            />
            <path d="M-9.5,0 Q-12.5,2.5 -14.5,-1" strokeLinecap="round" />
          </>
        )}
        {form === 'ring' && (
          <>
            <circle r="9" strokeWidth="2.6" />
            <circle r="2.3" fill="currentColor" stroke="none" />
          </>
        )}
        {form === 'diatom' && (
          <>
            <path
              d="M0,-11 L3,-4.5 L9.5,-5.5 L5.5,0 L9.5,5.5 L3,4.5 L0,11 L-3,4.5 L-9.5,5.5 L-5.5,0 L-9.5,-5.5 L-3,-4.5 Z"
              fill="currentColor"
              fillOpacity="0.28"
              strokeLinejoin="round"
            />
            <circle r="2.4" fill="currentColor" stroke="none" />
          </>
        )}
        {form === 'spore' && (
          <>
            <circle cx="3.8" cy="0" r="5.6" fill="currentColor" fillOpacity="0.28" />
            <circle cx="-3.2" cy="3.8" r="4.8" fill="currentColor" fillOpacity="0.28" />
            <circle cx="-3" cy="-3.8" r="4.6" fill="currentColor" fillOpacity="0.28" />
          </>
        )}
      </g>
    </svg>
  )
}

export function Morphology({ c, update }: SettingsProps) {
  const [selected, select] = useState(0)
  const active = Math.min(selected, c.species - 1)
  const colors = palettes[c.palette].slice(0, c.species)
  const sizes = c.speciesSizes ?? Array(8).fill(1)
  const spForms = c.speciesForms ?? Array(8).fill('orb')
  const letter = (i: number) => String.fromCharCode(65 + i)
  const currentForm: Form = spForms[active] ?? 'orb'
  const currentSize = Math.round((sizes[active] ?? 1) * 100)

  function setForm(form: Form) {
    const next = [...spForms]
    next[active] = form
    update({ speciesForms: next })
  }
  function setSpeciesSize(pct: number) {
    const next = [...sizes]
    next[active] = pct / 100
    update({ speciesSizes: next })
  }
  function applyAllForms() {
    update({ speciesForms: Array(8).fill(currentForm) })
  }

  return (
    <>
      <p>
        Select a species to customize its cell structure and relative size, or shuffle for varied
        organisms.
      </p>
      <div className="species-strip" style={{ gridTemplateColumns: `repeat(${Math.min(c.species, 4)}, 1fr)` }}>
        {colors.map((color, i) => {
          const f: Form = spForms[i] ?? 'orb'
          const sz = sizes[i] ?? 1
          return (
            <button
              key={i}
              aria-label={`Select species ${letter(i)}`}
              aria-pressed={active === i}
              onClick={() => select(i)}
            >
              <span className="species-badge">
                <b style={{ background: color }}>{letter(i)}</b>
                <small>{Math.round(sz * 100)}%</small>
              </span>
              <span style={{ color: color === '#fff' || color === '#ffffff' ? '#121212' : color }}>
                <FormIcon form={f} scale={0.62 + (sz - 0.5) * 0.34} />
              </span>
            </button>
          )
        })}
      </div>
      <div className="forms-grid">
        {forms.map((f) => (
          <button
            key={f}
            aria-pressed={currentForm === f}
            onClick={() => setForm(f)}
          >
            <FormIcon form={f} />
            <span>{formLabels[f]}</span>
          </button>
        ))}
      </div>
      <Slider
        label={`Species ${letter(active)} size`}
        value={currentSize}
        min={50}
        max={200}
        step={5}
        unit="%"
        onChange={setSpeciesSize}
      />
      <label className="check">
        <input
          type="checkbox"
          checked={!!c.sizePhysics}
          onChange={() => update({ sizePhysics: !c.sizePhysics })}
        />
        Scale collision radius by species size
      </label>
      <div className="actions morph-actions">
        <button onClick={applyAllForms} title="Apply this form to all species">
          Apply to all
        </button>
        <button onClick={() => update(uniformMorphology())}>Uniform</button>
        <button onClick={() => update(morphology(c.preset, c.seed))}>Reset</button>
        <button className="primary" onClick={() => update(morphology(-1, Date.now()))}>
          <Shuffle />
          Shuffle
        </button>
      </div>
    </>
  )
}

export function Display({ c, update }: SettingsProps) {
  return (
    <>
      <h3>Color palette</h3>
      <div className="palette">
        {(Object.keys(palettes) as Palette[]).map((key) => (
          <button key={key} aria-pressed={c.palette === key} onClick={() => update({ palette: key })}>
            {key}
            <span>
              {palettes[key].slice(0, c.species).map((col) => (
                <i key={col} style={{ background: col }} />
              ))}
            </span>
          </button>
        ))}
      </div>
      <Slider
        label="Particle size"
        min={40}
        max={200}
        value={c.size}
        unit="%"
        onChange={(size) => update({ size })}
      />
      <Slider
        label="Membrane glow"
        min={0}
        max={100}
        value={c.membrane ?? 0}
        unit="%"
        onChange={(membrane) => update({ membrane })}
      />
      <label className="check">
        <input type="checkbox" checked={!!c.nuclei} onChange={() => update({ nuclei: !c.nuclei })} />
        Show cell nuclei
      </label>
      <label className="check">
        <input type="checkbox" checked={c.grid} onChange={() => update({ grid: !c.grid })} />
        Show reference grid
      </label>
      <label className="check">
        <input type="checkbox" checked={c.wrap} onChange={() => update({ wrap: !c.wrap })} />
        Wrap particles across edges
      </label>
    </>
  )
}
export function Guide() {
  return (
    <>
      <p>
        Each colored dot is a particle. Nearby particles attract or repel one another according to their
        species. At very short distances, all particles push apart.
      </p>
      <h3>Explore the ecosystems</h3>
      <dl>
        {names.map((name, i) => (
          <div key={name}>
            <dt>{name}</dt>
            <dd>
              {
                [
                  'Layered groups chase neighboring colors.',
                  'Strong rotation pulls particles into eddies.',
                  'Like colors push apart into repeating patterns.',
                  'Bands of species pursue each other in waves.',
                  'Pairs form dense cores and loose outer shells.',
                  'Neighboring species gather into rosettes.',
                ][i]
              }
            </dd>
          </div>
        ))}
      </dl>
      <h3>Shape a world</h3>
      <p>
        Press and drag to attract, repel, swirl, seed or erase particles. Choose a color with the seed
        tool. Use the hand to pan when zoomed in. Right-drag to pan with any tool.
      </p>
      <p>
        Increase the force radius to reach more neighbors. Raise friction to slow particles down. Adjust
        individual relationships in the interaction matrix, customize each species&apos; form and size in
        Species forms, and tune membrane glow or cell nuclei in Display settings.
      </p>
      <h3>Playback and saving</h3>
      <p>
        Space pauses or resumes. Step advances one tick. Restart returns to the initial distribution with
        your current settings. Randomize generates a fresh set of rules and positions.
      </p>
      <p>
        Save world keeps a snapshot in this browser, including velocities and rules. The camera downloads
        the current view as a PNG.
      </p>
    </>
  )
}

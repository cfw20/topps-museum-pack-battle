import { createContext, useContext, useEffect, useId, useRef, useState } from 'react'
import { play } from './audio.js'
import { clubLine, inkSheen, inkTone, initials, kitOf, portraitFor, signatureFor } from './visuals.js'

export const TableContext = createContext({
  speed: 'dramatic',
  sleeve: 'obsidian',
  vip: false,
  inspect: null,
})

export function bannerFor(card) {
  if (card.isGrail) return 'The Grail'
  if (card.isBook && card.printRun === 1) return 'Book 1/1'
  if (card.signatureCount >= 10) return '10 signatures'
  if (card.flags?.museumGold && card.printRun === 1) return 'Museum Gold 1/1'
  if (card.flags?.museumGold) return 'Museum Gold'
  if (card.printRun === 1) return 'One of one'
  if (card.isRoll) return 'Roll of Honor'
  if (card.isBook) return 'Museum book'
  if (card.printRun && card.printRun <= 10) return `Serial /${card.printRun}`
  if (card.category === 'auto-relic') return 'Autograph relic'
  if (card.category === 'auto') return 'Autograph'
  if (card.category === 'relic') return 'Relic'
  return card.parallel
}

export function burst(color = '#e4c56a') {
  const canvas = document.createElement('canvas')
  canvas.className = 'confetti'
  canvas.width = window.innerWidth
  canvas.height = window.innerHeight
  document.body.appendChild(canvas)
  const ctx = canvas.getContext('2d')
  const bits = Array.from({ length: 90 }, () => ({
    x: canvas.width / 2,
    y: canvas.height * 0.42,
    vx: (Math.random() - 0.5) * 14,
    vy: Math.random() * -12 - 4,
    g: 0.28 + Math.random() * 0.1,
    w: 4 + Math.random() * 5,
    h: 6 + Math.random() * 8,
    rot: Math.random() * 6,
    vr: (Math.random() - 0.5) * 0.3,
    color: Math.random() > 0.5 ? color : '#f7f1e6',
  }))
  let frame
  const tick = () => {
    ctx.clearRect(0, 0, canvas.width, canvas.height)
    bits.forEach((bit) => {
      bit.vy += bit.g
      bit.x += bit.vx
      bit.y += bit.vy
      bit.rot += bit.vr
      ctx.save()
      ctx.translate(bit.x, bit.y)
      ctx.rotate(bit.rot)
      ctx.fillStyle = bit.color
      ctx.fillRect(-bit.w / 2, -bit.h / 2, bit.w, bit.h)
      ctx.restore()
    })
    frame = requestAnimationFrame(tick)
  }
  tick()
  setTimeout(() => {
    cancelAnimationFrame(frame)
    canvas.remove()
  }, 1400)
}

export function shake(strong) {
  document.body.classList.remove('shake', 'shake-hard')
  void document.body.offsetWidth
  document.body.classList.add(strong ? 'shake-hard' : 'shake')
  setTimeout(() => document.body.classList.remove('shake', 'shake-hard'), 560)
}

export function Walkout({ card, onDone }) {
  const [phase, setPhase] = useState('glow')
  function touch() {
    if (phase === 'glow') {
      play('heartbeat')
      setPhase('stamp')
    } else if (phase === 'stamp') setPhase('clue')
    else if (phase === 'clue') setPhase('slam')
    else onDone?.()
  }
  return (
    <button type="button" className={`walkout tier-${card.walkout} foil-${card.parallelId} phase-${phase}`} onClick={touch}>
      <span>{card.parallel}</span>
      <strong>{card.serial || card.subsetName}</strong>
      <em>{phase === 'glow' ? 'A hit is in the pack' : card.clue}</em>
      <small>{phase === 'slam' ? 'Slam to reveal' : 'Touch to keep going'}</small>
    </button>
  )
}

function useTilt(enabled) {
  const ref = useRef(null)
  const drag = useRef(false)
  const [style, setStyle] = useState({ '--mx': '50%', '--my': '18%' })
  function place(event) {
    const el = ref.current
    if (!el) return
    const rect = el.getBoundingClientRect()
    const x = Math.min(1, Math.max(0, (event.clientX - rect.left) / rect.width))
    const y = Math.min(1, Math.max(0, (event.clientY - rect.top) / rect.height))
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    setStyle({
      '--mx': `${x * 100}%`,
      '--my': `${y * 100}%`,
      transform: reduce ? undefined : `rotateX(${(0.5 - y) * 14}deg) rotateY(${(x - 0.5) * 16}deg)`,
    })
  }
  return {
    ref,
    style: enabled ? style : { '--mx': '50%', '--my': '12%' },
    onPointerDown(event) {
      if (!enabled) return
      drag.current = true
      event.currentTarget.setPointerCapture?.(event.pointerId)
      place(event)
    },
    onPointerMove(event) {
      if (!enabled) return
      if (event.pointerType === 'touch' && !drag.current) return
      place(event)
    },
    onPointerUp() {
      drag.current = false
      setStyle({ '--mx': '50%', '--my': '18%', transform: 'rotateX(0deg) rotateY(0deg)' })
    },
    onPointerLeave() {
      if (drag.current) return
      setStyle({ '--mx': '50%', '--my': '18%', transform: 'rotateX(0deg) rotateY(0deg)' })
    },
  }
}

function PlayerArt({ name, club }) {
  const portrait = portraitFor(name)
  const [failed, setFailed] = useState(false)
  const art = !portrait || failed
    ? <FallbackArt name={name} club={club} />
    : <img className="cutout" src={portrait.src} alt="" draggable="false" onError={() => setFailed(true)} />
  return (
    <div className="figure">
      <span className="cutout-glow">{art}</span>
    </div>
  )
}

function FallbackArt({ name, club }) {
  const [primary, secondary] = kitOf(club)
  return (
    <svg className="fallback-art cutout" viewBox="0 0 360 540" aria-hidden="true">
      <ellipse cx="180" cy="168" rx="62" ry="70" fill="#211912" />
      <path d="M104 230 C128 308 232 308 256 230 L292 520 H68 Z" fill="#140f0c" />
      <path d="M116 330 h128 v120 h-128z" fill={primary} />
      <path d="M116 330 h128 v14 h-128z" fill={secondary} />
      <text x="180" y="430" textAnchor="middle" fill="#f6f0e6" fontFamily="Georgia, serif" fontSize="46">{initials(name)}</text>
    </svg>
  )
}

function InkMark({ name, tone }) {
  const gid = useId().replace(/:/g, '')
  const sig = signatureFor(name)
  const sheen = inkSheen(tone)
  if (sig?.kind === 'ink' && sig.d) {
    return (
      <svg className="ink-svg" viewBox={sig.viewBox} aria-hidden="true">
        <defs>
          <linearGradient id={gid} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={sheen[0]} />
            <stop offset="46%" stopColor={sheen[1]} />
            <stop offset="100%" stopColor={sheen[2]} />
          </linearGradient>
        </defs>
        <path d={sig.d} fill={`url(#${gid})`} />
      </svg>
    )
  }
  if (!sig?.src) return null
  return (
    <span
      className="sig-mask"
      style={{
        backgroundImage: `linear-gradient(180deg, ${sheen[0]} 0%, ${sheen[1]} 46%, ${sheen[2]} 100%)`,
        WebkitMaskImage: `url("${sig.src}")`,
        maskImage: `url("${sig.src}")`,
      }}
    />
  )
}

function Signature({ card }) {
  if (!card.signatureCount || card.signatureCount > 3) return null
  const tone = inkTone(card)
  const archival = !card.isBook
  const names = (card.subjects || []).slice(0, 3)
  return (
    <div className={`autograph ink-${tone}${archival ? ' is-archival' : ''} count-${names.length}`} aria-hidden="true">
      {names.map((subject) => <InkMark key={subject.name} name={subject.name} tone={tone} />)}
    </div>
  )
}

function RelicWindow({ card }) {
  const kind = relicKind(card)
  if (!kind) return null
  const count = kind === 'jumbo' ? 1 : Math.max(1, Math.min(card.swatchCount || 1, 3))
  return (
    <div className={`relic-window kind-${kind}`} aria-hidden="true">
      {Array.from({ length: count }, (_, index) => (
        <div key={index} className={`swatch fabric-${kind} tone-${index}`}>
          {kind === 'nameplate' && <b>{card.letter || 'M'}</b>}
          {kind === 'patch' && <i className="stitch-crest"><em>UEFA</em></i>}
          {kind === 'laces' && <i className="lace-cord" />}
          {kind === 'collar' && <i className="rib-knit" />}
          {kind === 'boot' && <i className="boot-leather" />}
        </div>
      ))}
    </div>
  )
}

function relicKind(card) {
  if (['nameplate', 'patch', 'collar', 'laces', 'boot', 'jumbo'].includes(card.presentation)) return card.presentation
  if (card.swatchCount > 0 || card.presentation === 'swatch') return 'swatch'
  return null
}

export function BookSpread({ card }) {
  const [open, setOpen] = useState(true)
  const names = card.subjects || []
  return (
    <div className={`book-spread ${open ? 'open' : 'shut'}`}>
      <article className="book-panel cover">
        <small>Museum Collection</small>
        <strong>{card.subsetName}</strong>
        <ul>{names.slice(0, 10).map((subject) => <li key={subject.name}>{subject.name}</li>)}</ul>
        <em>{card.serial || card.parallel}</em>
      </article>
      <button type="button" className="book-hinge" onClick={() => setOpen((value) => !value)} aria-expanded={open}>
        {open ? 'Fold' : 'Open'}
      </button>
      <article className="book-panel inside">
        <header>{card.signatureCount ? `${card.signatureCount} signatures` : 'Relic book'}</header>
        <div className="book-photos">
          {names.slice(0, 4).map((subject) => (
            <figure key={subject.name}>
              <PlayerArt name={subject.name} club={subject.club} />
              <figcaption>{subject.name.split(' ').slice(-1)[0]}</figcaption>
            </figure>
          ))}
        </div>
        <RelicWindow card={card} />
        <Signature card={{ ...card, signatureCount: Math.min(card.signatureCount || 0, 3), subjects: names.slice(0, 3) }} />
        {card.signatureCount > 3 && <p className="book-more">+{card.signatureCount - 3} more signatures inside the folio</p>}
      </article>
    </div>
  )
}

export function CardFace({ card, slam, vip, sleeve, onInspect, spread, compact }) {
  const table = useContext(TableContext)
  const tilt = useTilt(!compact)
  if (!card) return null
  if (spread && card.isBook) return <BookSpread card={card} />
  const faceSleeve = sleeve || table.sleeve || 'obsidian'
  const sleeved = vip ?? table.vip
  const [primary, secondary] = kitOf(card.subjects?.[0]?.club)
  const many = (card.subjects?.length || 0) > 3
  const faces = many ? card.subjects.slice(0, 1) : (card.subjects || []).slice(0, 3)
  const canvas = card.presentation === 'canvas' || /canvas/i.test(card.subsetName || '') || Boolean(card.flags?.canvas)
  const archival = (card.signatureCount || 0) > 0 && !card.isBook
  function open(event) {
    if (event.target.closest('button, a, input')) return
    const fn = onInspect || table.inspect
    fn?.(card)
  }
  return (
    <article
      className={[
        'mcard',
        slam ? 'slam' : '',
        sleeved ? 'sleeved' : '',
        `sleeve-${faceSleeve}`,
        compact ? 'compact' : '',
        card.isGrail ? 'is-grail' : '',
        card.isRoll ? 'is-roll' : '',
        card.isBook ? 'is-book' : '',
        card.flags?.framed ? 'is-framed' : '',
        archival ? 'is-archival' : '',
        card.flags?.museumGold ? 'is-goldbox' : '',
        `pres-${card.presentation}`,
      ].filter(Boolean).join(' ')}
      data-foil={card.parallelId || 'base'}
      data-subset={card.subsetKey}
      data-presentation={card.presentation}
      style={{ '--kit': primary, '--kit2': secondary }}
      onClick={open}
      onKeyDown={(event) => {
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault()
          open(event)
        }
      }}
      role="button"
      tabIndex={0}
      aria-label={`${card.title}, ${card.subsetName}, ${card.score?.total?.toLocaleString?.() || 0} points`}
    >
      <div
        className="mcard-tilt"
        ref={tilt.ref}
        style={tilt.style}
        onPointerDown={tilt.onPointerDown}
        onPointerMove={tilt.onPointerMove}
        onPointerUp={tilt.onPointerUp}
        onPointerLeave={tilt.onPointerLeave}
      >
        <div className="mcard-stock">
          <div className="mcard-core">
            <header className="mcard-brand">
              <span>Museum</span>
              <small>25–26 UEFA</small>
            </header>
            <p className="mcard-subset">{card.subsetName}</p>
            {card.rookie && <em className="rc">RC</em>}
            {card.serial && <b className="serial-stamp">{card.serial}</b>}
            {card.isRoll && <b className="honor-plaque">Roll of Honor</b>}
            {card.isGrail && <b className="grail-plaque">The Grail</b>}
            <div className={`photo-well faces-${faces.length}${canvas ? ' is-canvas' : ''}`}>
              <span className="spot" />
              <span className="grain" />
              <span className="vignette" />
              {faces.map((subject) => <PlayerArt key={subject.name} name={subject.name} club={subject.club} />)}
              <div className="namebar">
                {many ? <h3>{card.subsetName}</h3> : <h3>{card.title}</h3>}
                <p>{many ? `${card.subjects.length} names` : clubLine(card)}</p>
              </div>
            </div>
            {many && (
              <ul className="book-names">
                {card.subjects.slice(0, 8).map((subject) => <li key={subject.name}>{subject.name}</li>)}
              </ul>
            )}
            <RelicWindow card={card} />
            <Signature card={card} />
            {card.isBook && <span className="book-tab">Booklet · open to inspect</span>}
            <footer className="mcard-foot">
              <span>{card.parallel}</span>
              <strong>{(card.score?.total || 0).toLocaleString()} pts</strong>
            </footer>
          </div>
          <div className="foil-edge" />
          <div className="sheen" />
        </div>
      </div>
    </article>
  )
}

export function useCount(target) {
  const [value, setValue] = useState(0)
  useEffect(() => {
    let frame
    const start = performance.now()
    const tick = (now) => {
      const t = Math.min(1, (now - start) / 450)
      setValue(Math.round(target * (1 - (1 - t) ** 3)))
      if (t < 1) frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [target])
  return value
}

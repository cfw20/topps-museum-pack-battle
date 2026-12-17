import { useEffect, useRef, useState } from 'react'
import { play } from './audio.js'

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

export function Walkout({ card, fast, onDone }) {
  const [phase, setPhase] = useState('glow')
  const done = useRef(false)
  function finish() {
    if (done.current) return
    done.current = true
    onDone()
  }
  useEffect(() => {
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (reduce) {
      finish()
      return undefined
    }
    const mythic = card.walkout === 'mythic'
    const epic = card.walkout === 'epic'
    const steps = fast ? [100, 120, 120, 140] : mythic ? [620, 700, 860, 460] : epic ? [360, 400, 460, 300] : [200, 220, 240, 200]
    play(mythic && card.isGrail ? 'grail' : 'charge')
    let elapsed = 0
    const timers = steps.map((ms, index) => {
      elapsed += ms
      return setTimeout(() => {
        if (index === 0) setPhase('stamp')
        else if (index === 1) setPhase('clue')
        else if (index === 2) setPhase('slam')
        else finish()
      }, elapsed)
    })
    return () => timers.forEach(clearTimeout)
  }, [card.uid])
  return (
    <button type="button" className={`walkout tier-${card.walkout} foil-${card.parallelId} phase-${phase}`} onClick={finish}>
      <span>{card.parallel}</span>
      <strong>{card.serial || card.subsetName}</strong>
      <em>{phase === 'glow' ? 'A hit is in the pack' : card.clue}</em>
      <small>Click to slam it</small>
    </button>
  )
}

export function CardFace({ card, slam, vip, onToggle }) {
  const [open, setOpen] = useState(false)
  if (!card) return null
  const many = card.subjects.length > 3
  return (
    <article
      className={`card look-${card.presentation} ${slam ? 'slam' : ''} ${vip ? 'sleeved' : ''} ${open ? 'open' : ''}`}
      data-foil={card.parallelId}
      onClick={() => {
        setOpen((value) => !value)
        onToggle?.()
      }}
    >
      <div className="foil" />
      <header>
        <span>{card.subsetName}</span>
        {card.serial && <b className="serial">{card.serial}</b>}
      </header>
      {card.rookie && <em className="rc">RC</em>}
      {many ? (
        <ul className="book-names">
          {card.subjects.map((subject, index) => <li key={`${subject.name}${index}`}>{subject.name}</li>)}
        </ul>
      ) : (
        <>
          <h3>{card.title}</h3>
          <p>{card.subjects.map((subject) => subject.club).filter((club, index, list) => list.indexOf(club) === index).join(' · ')}</p>
        </>
      )}
      <Relic card={card} />
      {card.signatureCount > 0 && card.signatureCount <= 3 && (
        <div className="sig">{card.subjects.map((subject) => subject.name.split(' ').slice(-1)[0]).join(' · ')}</div>
      )}
      <footer>
        <span>{card.parallel}</span>
        <strong>{card.score.total.toLocaleString()} pts</strong>
      </footer>
      {open && (
        <div className="breakdown">
          {card.score.lines.map((line) => (
            <div key={`${line.label}${line.value}`}>
              <span>{line.label}</span>
              <b>{line.value}</b>
            </div>
          ))}
          <div className="sum"><span>Card total</span><b>{card.score.total.toLocaleString()}</b></div>
        </div>
      )}
    </article>
  )
}

function Relic({ card }) {
  if (card.presentation === 'book') return <div className="relic book"><span>Museum book</span></div>
  if (card.presentation === 'nameplate') return <div className="relic plate"><b>{card.letter}</b></div>
  if (card.presentation === 'boot') return <div className="relic boot" />
  if (card.presentation === 'laces') return <div className="relic laces" />
  if (card.presentation === 'collar') return <div className="relic collar" />
  if (card.presentation === 'patch') return <div className="relic patch"><span>Patch</span></div>
  if (card.presentation === 'jumbo') return <div className="relic jumbo"><span>Jumbo</span></div>
  if (card.swatchCount > 0) return <div className="relic swatch"><span>{card.swatchCount > 1 ? `${card.swatchCount} swatches` : 'Swatch'}</span></div>
  if (card.presentation === 'honor') return <div className="relic honor">Roll</div>
  if (card.presentation === 'grail') return <div className="relic grail">Grail</div>
  if (card.presentation === 'jackpot') return <div className="relic jackpot">Gold</div>
  return <div className="crest">{monogram(card.subjects[0]?.club)}</div>
}

function monogram(club = '') {
  const words = club.replace(/\./g, '').split(' ').filter((word) => !['FC', 'AC', 'AS', 'AFC', 'SSC', 'RC', 'KRC', 'de', 'C'].includes(word))
  return (words[0]?.[0] || 'M') + (words[1]?.[0] || '')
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

import { useEffect, useRef, useState } from 'react'
import { play } from './audio.js'
import { CardFace, burst, shake } from './card.jsx'

export function isHitCard(card) {
  if (!card) return false
  if (card.slot === 'base' && !card.printRun) return false
  return true
}

export function suspenseBadge(card) {
  if (card.isBook && (card.printRun === 1 || card.serial === '1/1')) return '1/1 BOOK'
  if (card.isBook) return 'BOOK'
  if (card.isGrail) return 'THE GRAIL'
  if (card.isRoll) return 'ROLL OF HONOR'
  if (card.flags?.museumGold) return 'MUSEUM GOLD'
  if (card.slot === 'auto-relic' || card.category === 'auto-relic') return 'AUTOGRAPH RELIC'
  if (card.slot === 'auto' || card.category === 'auto') return 'AUTOGRAPH'
  if (card.slot === 'relic' || card.category === 'relic') return 'RELIC'
  if (card.printRun) return `/${card.printRun}`
  return String(card.parallel || 'HIT').toUpperCase()
}

function clue(card) {
  const clubs = []
  for (const subject of card.subjects || []) {
    if (subject.club && !clubs.includes(subject.club)) clubs.push(subject.club)
  }
  if (clubs.length) return clubs.slice(0, 2).join(' · ')
  return card.clue || 'Museum hit'
}

function reducedMotion() {
  return typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

function fanfare(card) {
  if (card.isGrail) return 'grail'
  if (card.walkout === 'mythic' || card.printRun === 1 || card.isBook) return 'mythic'
  if (card.walkout || isHitCard(card)) return 'hit'
  return 'flip'
}

export function ManualCard({ card, vip, fast, onShown }) {
  const [stage, setStage] = useState('down')
  if (!card) return <div className="card-back"><span className="muted">Still sealed</span></div>
  function reveal() {
    setStage('up')
    play(fanfare(card))
    if (card.walkout === 'mythic' || card.printRun === 1 || card.isGrail || card.isBook) {
      burst(card.isGrail ? '#fff1b8' : '#79ffbf')
      shake(true)
    } else if (isHitCard(card)) {
      burst()
      shake(false)
    }
    onShown?.()
  }
  if (stage === 'up') return <CardFace card={card} vip={vip} slam />
  if (stage === 'peek') {
    return (
      <button type="button" className={`peek-card ${fast ? 'fast' : ''}`} data-foil={card.parallelId} onClick={reveal}>
        <span className="peek-kicker">{suspenseBadge(card)}</span>
        <strong>{card.serial || (card.printRun ? `/${card.printRun}` : card.subsetName)}</strong>
        <em>{clue(card)}</em>
        <b>SLAM TO REVEAL</b>
      </button>
    )
  }
  return (
    <button type="button" className={`card-back ${fast ? 'fast' : ''}`} onClick={() => {
      if (isHitCard(card)) {
        play('heartbeat')
        setStage('peek')
      } else reveal()
    }}>
      <small>2025–26 MUSEUM</small>
      <strong>SLAM</strong>
      <span>Touch to show</span>
    </button>
  )
}

export function PackSeal({ title, detail, jackpot, fast, tearing, onSlam, onTorn }) {
  const startX = useRef(null)
  const swiped = useRef(false)
  return (
    <button
      type="button"
      className={`seal ${tearing ? 'tearing' : ''} ${fast ? 'fast' : ''} ${jackpot ? 'is-jackpot' : ''}`}
      onPointerDown={(event) => { startX.current = event.clientX }}
      onPointerUp={(event) => {
        if (startX.current == null) return
        if (Math.abs(event.clientX - startX.current) > 42) swiped.current = true
        startX.current = null
      }}
      onClick={() => {
        if (tearing) {
          onTorn()
          return
        }
        if (swiped.current) swiped.current = false
        onSlam()
      }}
      onAnimationEnd={(event) => {
        if (!tearing || event.animationName !== 'seam-glow') return
        onTorn()
      }}
    >
      <div>
        <small>2025–26 MUSEUM</small>
        <strong>{tearing ? 'The foil is tearing' : 'Slam the seal'}</strong>
        <span className="muted">{title}</span>
        {detail && <span className="recipe">{detail}</span>}
        <span className="seam" aria-hidden="true" />
        <span className="muted">{tearing ? 'Tap again to see the cards' : 'Tap, swipe, or press Space'}</span>
      </div>
    </button>
  )
}

export function OpeningTheater({ opening, fast, vip, onExit, onSummary }) {
  const packs = opening.packs?.length ? opening.packs : [opening.cards]
  const [packIndex, setPackIndex] = useState(0)
  const [phase, setPhase] = useState('seal')
  const [index, setIndex] = useState(0)
  const [shown, setShown] = useState(false)
  const [revealed, setRevealed] = useState([])
  const pack = packs[packIndex] || []
  const card = pack[index]
  const jackpot = Boolean(opening.jackpot || pack.some((item) => item.flags?.museumGold))
  const multi = packs.length > 1
  const title = multi ? `Pack ${packIndex + 1} of ${packs.length}` : `${pack.length} cards in the pack`
  const detail = opening.format === 'hattrick' || opening.format === 'hattrick-box' ? 'Relic → Autograph → Autograph Relic' : null
  const shownScore = revealed.reduce((sum, item) => sum + (item.score?.total || 0), 0)

  function mark(next) {
    setRevealed((list) => (list.some((item) => item.uid === next.uid) ? list : [...list, next]))
    setShown(true)
  }

  function slamSeal() {
    play('crinkle')
    play('thud')
    if (reducedMotion()) {
      setPhase('cards')
      setIndex(0)
      setShown(false)
      return
    }
    setPhase('tear')
  }

  function torn() {
    setPhase('cards')
    setIndex(0)
    setShown(false)
  }

  function finishPack() {
    if (packIndex + 1 < packs.length) {
      setPackIndex(packIndex + 1)
      setIndex(0)
      setShown(false)
      setPhase('seal')
      return
    }
    setPhase('summary')
    onSummary?.()
  }

  function nextStep() {
    if (phase !== 'grid' && index + 1 < pack.length) {
      setIndex(index + 1)
      setShown(false)
      return
    }
    finishPack()
  }

  function revealAll() {
    setRevealed((list) => {
      const seen = new Set(list.map((item) => item.uid))
      return [...list, ...pack.filter((item) => !seen.has(item.uid))]
    })
    setShown(true)
    setPhase('grid')
    play('flip')
  }

  useEffect(() => {
    function onKey(event) {
      if (event.key !== ' ' && event.key !== 'Enter') return
      const tag = event.target?.tagName
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || event.target?.isContentEditable) return
      if (event.target?.closest?.('button, a')) return
      if (phase === 'seal') {
        event.preventDefault()
        slamSeal()
      } else if (phase === 'tear') {
        event.preventDefault()
        torn()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [phase])

  return (
    <div className="stack">
      {jackpot && <div className="jackpot-banner" role="status">MUSEUM GOLD JACKPOT BOX! (8 AUTOS)</div>}
      <div className="row">
        <strong>Shown total {shownScore.toLocaleString()}</strong>
        <span className="muted">{phase === 'summary' ? 'Case complete' : `${title}${card && phase === 'cards' ? ` · card ${index + 1} of ${pack.length}` : ''}`}</span>
      </div>
      {(phase === 'seal' || phase === 'tear') && (
        <PackSeal title={title} detail={detail} jackpot={jackpot} fast={fast} tearing={phase === 'tear'} onSlam={slamSeal} onTorn={torn} />
      )}
      {phase === 'cards' && card && (
        <div className="stack">
          <div className="stage-row">
            <ManualCard key={card.uid} card={card} vip={vip} fast={fast} onShown={() => mark(card)} />
          </div>
          <div className="row">
            {shown && <button className="btn btn-gold" type="button" onClick={nextStep}>{index + 1 < pack.length ? 'Next card' : packIndex + 1 < packs.length ? `Slam pack ${packIndex + 2} of ${packs.length}` : 'See the case total'}</button>}
            <button className="btn" type="button" onClick={revealAll}>Reveal all</button>
          </div>
        </div>
      )}
      {phase === 'grid' && (
        <div className="stack">
          <div className="grid-cards">
            {pack.map((item) => <CardFace key={item.uid} card={item} vip={vip} />)}
          </div>
          <button className="btn btn-gold" type="button" onClick={nextStep}>{packIndex + 1 < packs.length ? `Slam pack ${packIndex + 2} of ${packs.length}` : 'See the case total'}</button>
        </div>
      )}
      {phase === 'summary' && (
        <div className="summary">
          <span className="muted">Case total</span>
          <em>{opening.score.toLocaleString()}</em>
          {opening.theme && <p>{opening.theme}</p>}
          <p>Best hit {opening.cards.slice().sort((a, b) => b.score.total - a.score.total)[0].title}</p>
          <button className="btn btn-ghost" type="button" onClick={onExit}>Back to the case</button>
        </div>
      )}
    </div>
  )
}

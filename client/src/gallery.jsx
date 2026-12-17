import { useMemo, useState } from 'react'
import { CardFace } from './card.jsx'
import { galleryDeck } from '../../server/engine.mjs'

const FILTERS = [
  ['all', 'All looks'],
  ['base', 'Base colors'],
  ['auto', 'Autographs'],
  ['relic', 'Relics'],
  ['book', 'Booklets'],
  ['chase', '1/1 chase'],
  ['monument', 'Roll & Grail'],
]

export function Gallery() {
  const deck = useMemo(() => galleryDeck(), [])
  const [filter, setFilter] = useState('all')
  const [foil, setFoil] = useState('all')
  const [query, setQuery] = useState('')
  const foils = useMemo(() => ['all', ...new Set(deck.map((card) => card.parallel))], [deck])
  const shown = deck.filter((card) => {
    if (!matches(card, filter)) return false
    if (foil !== 'all' && card.parallel !== foil) return false
    if (query) {
      const blob = `${card.title} ${card.subsetName} ${card.parallel} ${card.subjects.map((subject) => subject.name).join(' ')}`.toLowerCase()
      if (!blob.includes(query.toLowerCase())) return false
    }
    return true
  })
  return (
    <div className="stack">
      <div className="panel stack">
        <h2>Card Gallery</h2>
        <p className="muted">What the cards look like before you rip them. Every subset, parallel color, and 1/1 chase is here, with the photo, patch, frame, or booklet it carries, plus the odds and the point sheet.</p>
        <div className="tabs">
          {FILTERS.map(([id, label]) => (
            <button key={id} type="button" className={`btn ${filter === id ? 'btn-gold' : ''}`} onClick={() => setFilter(id)}>{label}</button>
          ))}
        </div>
        <div className="filters">
          <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search a player or subset" aria-label="Search the gallery" />
          <select value={foil} onChange={(event) => setFoil(event.target.value)} aria-label="Parallel color">
            {foils.map((item) => <option key={item}>{item}</option>)}
          </select>
        </div>
        <p className="muted">{shown.length} cards on the wall. Click one to tilt it full size.</p>
      </div>
      <div className="grid-cards gallery-grid">
        {shown.map((card) => <CardFace key={card.uid} card={card} />)}
      </div>
    </div>
  )
}

function matches(card, filter) {
  if (filter === 'all') return true
  if (filter === 'base') return card.subsetKey === 'base'
  if (filter === 'auto') return card.category === 'auto' || card.category === 'auto-relic' || card.signatureCount > 0
  if (filter === 'relic') return card.category === 'relic' || card.category === 'auto-relic' || card.swatchCount > 0
  if (filter === 'book') return card.isBook
  if (filter === 'chase') return card.printRun === 1 || card.isGrail
  if (filter === 'monument') return card.isRoll || card.isGrail
  return true
}

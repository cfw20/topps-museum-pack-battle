import { useState } from 'react'

const CATS = [
  ['official', 'Official Boxes'],
  ['specialty', 'Specialty Packs'],
  ['cases', 'High-Roller / Cases'],
]

export function priceLabel(cost, vip, tokens = 0) {
  if (!cost) return ''
  if (cost.coins && !cost.gems && !cost.energy) return `${cost.coins.toLocaleString()} coins`
  if (cost.gems && !cost.energy) return `${cost.gems} gems`
  if (vip && cost.energy) return cost.gems ? `${cost.gems} gems · VIP energy` : 'VIP energy'
  if (tokens && cost.label?.includes('Hat-Trick Pack')) return 'token or energy'
  const parts = []
  if (cost.gems) parts.push(`${cost.gems} gems`)
  if (cost.energy) parts.push(`${cost.energy} energy`)
  if (cost.coinAlt) parts.push(`or ${cost.coinAlt.toLocaleString()} coins`)
  return parts.join(' ')
}

export function PackPicker({ costs, ids, format, setFormat, vip, tokens = 0, clubs = [], club, setClub }) {
  const [cat, setCat] = useState(costs[format]?.category || 'official')
  const visible = CATS.filter(([id]) => ids.some((formatId) => (costs[formatId]?.category || 'official') === id))
  const active = visible.some(([id]) => id === cat) ? cat : (visible[0]?.[0] || 'official')
  const shown = ids.filter((id) => (costs[id]?.category || 'official') === active)
  return (
    <div className="stack">
      <div className="pack-tabs" role="tablist" aria-label="Pack categories">
        {visible.map(([id, label]) => (
          <button key={id} type="button" role="tab" aria-selected={active === id} className={`btn ${active === id ? 'btn-gold' : ''}`} onClick={() => setCat(id)}>{label}</button>
        ))}
      </div>
      <div className="choices">
        {shown.map((id) => (
          <button key={id} type="button" className={`choice ${format === id ? 'active' : ''}`} onClick={() => setFormat(id)}>
            <b>{costs[id].label}</b>
            <span className="recipe">{costs[id].recipe}</span>
            <span className="muted">{priceLabel(costs[id], vip, tokens)}</span>
          </button>
        ))}
      </div>
      {format === 'club' && setClub && (
        <label className="stack">Club
          <select aria-label="Pick your club" value={club || clubs[0] || ''} onChange={(event) => setClub(event.target.value)}>
            {clubs.map((name) => <option key={name} value={name}>{name}</option>)}
          </select>
        </label>
      )}
    </div>
  )
}

export function FastToggle({ fast, setFast }) {
  return (
    <label className="muted">
      <input type="checkbox" checked={fast} onChange={(event) => {
        const next = event.target.checked
        setFast(next)
        localStorage.setItem('museum-fast', next ? '1' : '0')
      }} /> Fast flips
      <span> Snappier after you tap. Every card still waits for your touch.</span>
    </label>
  )
}

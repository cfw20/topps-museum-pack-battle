import { useEffect } from 'react'
import { BookSpread, CardFace, bannerFor } from './card.jsx'
import { clubLine, oddsLine, portraitFor, signatureFor } from './visuals.js'

function CreditLink({ credit }) {
  const sports = credit.origin === 'thesportsdb' || credit.origin === 'thesportsdb-rembg' || /thesportsdb/i.test(credit.source || '')
  const label = sports ? 'TheSportsDB' : 'Wikimedia Commons'
  if (!credit.source) return label
  return <a href={credit.source} target="_blank" rel="noreferrer">{label}</a>
}

export function Inspect({ card, onClose }) {
  useEffect(() => {
    function onKey(event) {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])
  if (!card) return null
  const credits = []
  const seen = new Set()
  for (const subject of card.subjects || []) {
    const portrait = portraitFor(subject.name)
    if (!portrait || seen.has(subject.name)) continue
    seen.add(subject.name)
    const signature = signatureFor(subject.name)
    credits.push({ name: subject.name, ...portrait, signature })
  }
  const odds = oddsLine(card)
  return (
    <div className="inspect-back" role="presentation" onClick={onClose}>
      <div className="inspect-sheet" role="dialog" aria-modal="true" aria-label={`${card.title} card inspect`} onClick={(event) => event.stopPropagation()}>
        <div className="inspect-stage">
          {card.isBook ? <BookSpread card={card} /> : <CardFace card={card} spread={false} onInspect={() => {}} />}
          {!card.isBook && <p className="inspect-kicker">{bannerFor(card)}</p>}
        </div>
        <div className="inspect-copy">
          <div className="row">
            <h2>{card.title}</h2>
            <button type="button" className="btn btn-ghost" onClick={onClose}>Close</button>
          </div>
          <p className="muted">{card.subsetName} · {card.parallel}{card.serial ? ` · ${card.serial}` : ''} · {clubLine(card)}</p>
          {odds && <p className="pill">{odds}</p>}
          <h3>Point breakdown</h3>
          <div className="breakdown-list">
            {(card.score?.lines || []).map((line, index) => (
              <div key={`${line.label}${index}`}>
                <span>{line.label}</span>
                <b>{line.value}</b>
              </div>
            ))}
            <div className="sum"><span>Card total</span><b>{(card.score?.total || 0).toLocaleString()}</b></div>
          </div>
          <p className="muted">Tilt the card. The foil follows the light. Booklets open on the hinge.</p>
          <div className="credits">
            {credits.map((credit) => (
              <p key={credit.name}>
                {credit.illustrated
                  ? `${credit.name}: illustrated museum portrait`
                  : <>{credit.name}: {credit.credit} · {credit.license} · <CreditLink credit={credit} /></>}
                {credit.signature?.src ? <> · signature: {credit.signature.credit || 'Wikimedia Commons'}</> : <> · signature: no public signature</>}
              </p>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}

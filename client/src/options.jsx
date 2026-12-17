export const EMPTY_MODS = {
  surge: false,
  double: false,
  relicRampage: false,
  lowNumber: false,
  legendBoost: false,
  suddenAlways: false,
}

const MODS = [
  ['surge', 'Rookie Surge', 'Rookies score ×1.5'],
  ['double', 'Double-or-Nothing', 'Stake 800 coins'],
  ['relicRampage', 'Relic Rampage', 'Relics score ×2'],
  ['lowNumber', 'Low-Numbered Bounty', '/25 or lower adds +500'],
  ['legendBoost', 'Legend Boost', 'Icons score ×1.5'],
  ['suddenAlways', 'Sudden Death Always On', 'One extra card even if it is not tied'],
]

export function Modifiers({ value, onChange, hideDouble = false }) {
  return (
    <div className="modifiers">
      {MODS.filter(([key]) => !(hideDouble && key === 'double')).map(([key, title, detail]) => (
        <label key={key} className={value[key] ? 'on' : ''}>
          <input
            type="checkbox"
            checked={Boolean(value[key])}
            onChange={(event) => onChange({ ...value, [key]: event.target.checked })}
          />
          <span><b>{title}</b><small>{detail}</small></span>
        </label>
      ))}
    </div>
  )
}

export function ClubPicker({ clubs = [], selected, onChange }) {
  function toggle(club) {
    if (selected.includes(club)) onChange(selected.filter((item) => item !== club))
    else if (selected.length < 3) onChange([...selected, club])
  }
  return (
    <div className="club-pick">
      <p className="muted">Pick 1–3 clubs. Their hits score ×2.</p>
      <div className="club-grid">
        {clubs.map((club) => (
          <button key={club} type="button" className={selected.includes(club) ? 'active' : ''} onClick={() => toggle(club)}>{club}</button>
        ))}
      </div>
    </div>
  )
}

export function modifierPills(mods = {}) {
  const pills = []
  if (mods.surge) pills.push('Rookie Surge')
  if (mods.double) pills.push('Double or nothing')
  if (mods.relicRampage) pills.push('Relic Rampage')
  if (mods.lowNumber) pills.push('Low-Numbered Bounty')
  if (mods.legendBoost) pills.push('Legend Boost')
  if (mods.suddenAlways) pills.push('Sudden death on')
  return pills
}

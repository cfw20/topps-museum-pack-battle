export function HallOfFame({ user, costs }) {
  const highs = user.highs || {}
  const packs = Object.entries(highs.packs || {}).sort((a, b) => (b[1]?.score || 0) - (a[1]?.score || 0))
  const card = highs.card
  return (
    <div className="panel stack">
      <h2>High Scores</h2>
      <p className="muted">Personal bests stay saved in this browser. A new gallery update does not clear them.</p>
      <div className="score-grid">
        <article>
          <span>Best pack</span>
          <strong>{(highs.pack || user.bestPack || 0).toLocaleString()}</strong>
        </article>
        <article>
          <span>Best card</span>
          <strong>{(highs.cardScore || user.bestCard || 0).toLocaleString()}</strong>
          {card && <em>{card.player} · {card.parallel}{card.serial ? ` · ${card.serial}` : ''}</em>}
          {!card && (highs.cardScore || user.bestCard) > 0 && <em>Details save on the next record pull.</em>}
        </article>
        <article>
          <span>Best battle</span>
          <strong>{(highs.battle?.score || 0).toLocaleString()}</strong>
          {highs.battle && <em>vs {highs.battle.oppName}</em>}
        </article>
        <article>
          <span>Biggest margin</span>
          <strong>{(highs.margin?.margin || 0).toLocaleString()}</strong>
          {highs.margin && <em>{(highs.margin.score || 0).toLocaleString()}–{(highs.margin.opp || 0).toLocaleString()}</em>}
        </article>
        <article>
          <span>Longest streak</span>
          <strong>{highs.streak || user.bestStreak || 0}</strong>
        </article>
      </div>
      <h3>By pack</h3>
      {packs.length === 0 && <p className="muted">Rip a pack and the board fills in.</p>}
      {packs.map(([id, row]) => (
        <div className="mission" key={id}>
          <span>{costs?.[id]?.label || id}</span>
          <b>{(row.score || 0).toLocaleString()}</b>
        </div>
      ))}
    </div>
  )
}

export function LeaderTables({ board }) {
  if (!board) return null
  return (
    <div className="layout">
      {[['packs', 'Best pack'], ['cards', 'Best card'], ['streaks', 'Win streak'], ['wins', 'Wins']].map(([key, label]) => (
        <div className="panel" key={key}>
          <h3>{label}</h3>
          <table className="table">
            <thead><tr><th>Gallery</th><th>{label}</th></tr></thead>
            <tbody>
              {board[key].length === 0 && <tr><td colSpan={2}>No scores yet</td></tr>}
              {board[key].map((row, index) => (
                <tr key={row.id}>
                  <td>{index + 1}. {row.name}{row.seed ? ' · gallery' : ''}</td>
                  <td>{row[key === 'packs' ? 'bestPack' : key === 'cards' ? 'bestCard' : key === 'streaks' ? 'streak' : 'wins']}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ))}
    </div>
  )
}

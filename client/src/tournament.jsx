import { useRef, useState } from 'react'
import { api } from './api.js'
import { play } from './audio.js'
import { EMPTY_MODS, Modifiers } from './options.jsx'
import { OpeningTheater } from './reveal.jsx'

const RIVALS = [
  ['prodigy', 'The Prodigy'],
  ['rookie', 'Rookie Collector'],
  ['gallery', 'Gallery Regular'],
  ['archivist', 'Night Archivist'],
  ['vaultkeeper', 'Vault Keeper'],
  ['highroller', 'High Roller'],
  ['auctioneer', 'The Auctioneer'],
  ['casebreaker', 'Case Breaker'],
]

export function Tournament({ state, celebrate, refresh, setError }) {
  const [size, setSize] = useState(4)
  const [mods, setMods] = useState(EMPTY_MODS)
  const [bracket, setBracket] = useState(null)
  const [rip, setRip] = useState(null)
  const [busy, setBusy] = useState(false)
  const settled = useRef(false)

  async function start() {
    setBusy(true)
    setError('')
    try {
      const entered = await api.enterDuel(size === 8 ? 'ko8' : 'ko4', mods.double)
      const field = RIVALS.slice(0, size - 1).map(([id, name], index) => ({ id: `ai-${index}`, name, persona: id, you: false }))
      const you = { id: 'you', name: state.user.name || 'You', persona: 'gallery', you: true }
      const seeds = size === 8 ? [you, field[0], field[3], field[4], field[1], field[5], field[2], field[6]] : [you, field[1], field[0], field[2]]
      const round = pair(seeds.filter(Boolean))
      const filled = await fillSpectators(round, mods)
      setBracket({
        size,
        mods,
        rounds: [filled],
        roundIndex: 0,
        userCards: [],
        reached: 0,
        champion: false,
        done: false,
      })
      if (entered.user) celebrate({ user: entered.user })
    } catch (error) {
      setError(error.message)
    } finally {
      setBusy(false)
    }
  }

  async function playMatch() {
    const round = bracket.rounds[bracket.roundIndex]
    const match = round.find((item) => item.you && !item.played)
    if (!match) return
    setBusy(true)
    setError('')
    try {
      const yours = await api.freshOpening('hobby', { ...bracket.mods, neutral: false })
      const opp = await api.freshOpening('hobby', { ...bracket.mods, neutral: true, persona: match.persona })
      settled.current = false
      setRip({
        opening: yours.opening,
        oppScore: opp.opening.score,
        oppBest: best(opp.opening.cards),
        match,
      })
    } catch (error) {
      setError(error.message)
    } finally {
      setBusy(false)
    }
  }

  async function settleRip() {
    if (settled.current || !rip || !bracket) return
    settled.current = true
    const { opening, oppScore, oppBest, match } = rip
    const round = bracket.rounds[bracket.roundIndex]
    try {
      const banked = await api.bankOpening(opening.cards, 'hobby')
      celebrate(banked)
      const yourScore = opening.score
      const win = yourScore >= oppScore
      const nextRounds = bracket.rounds.map((items, index) => (index === bracket.roundIndex ? items.map((item) => (item === match ? { ...item, played: true, yourScore, oppScore, win, yourBest: best(opening.cards), oppBest, cards: opening.cards } : item)) : items))
      const userCards = [...bracket.userCards, ...opening.cards]
      const reached = bracket.reached + (win ? 1 : 0)
      let rounds = nextRounds
      const done = !win || round.length === 1
      if (win && round.length > 1) {
        const winners = nextRounds[bracket.roundIndex].map(winnerOf)
        rounds = [...nextRounds, await fillSpectators(pair(winners), bracket.mods)]
      }
      setBracket({ ...bracket, rounds, roundIndex: win && round.length > 1 ? bracket.roundIndex + 1 : bracket.roundIndex, userCards, reached, champion: win && round.length === 1, done })
      play(win ? 'hit' : 'lose')
    } catch (error) {
      settled.current = false
      setError(error.message)
    }
  }

  async function finish() {
    setBusy(true)
    try {
      const award = await api.awardTournament({
        format: bracket.size === 8 ? 'ko8' : 'ko4',
        roundReached: bracket.reached,
        champion: bracket.champion,
        score: bracket.userCards.reduce((sum, card) => sum + card.score.total, 0),
        oppName: bracket.champion ? 'The bracket' : 'Knockout',
      })
      celebrate(award)
      play(bracket.champion ? 'win' : 'lose')
      await refresh()
      setBracket(null)
    } catch (error) {
      setError(error.message)
    } finally {
      setBusy(false)
    }
  }

  if (!bracket) {
    return (
      <div className="panel stack">
        <h2>Knockout bracket</h2>
        <p className="muted">You play one hobby box each round. The other matches are called on the floor. Prizes climb if you keep winning.</p>
        <div className="choices">
          {[4, 8].map((count) => (
            <button key={count} type="button" className={`choice ${size === count ? 'active' : ''}`} onClick={() => setSize(count)}>
              <b>{count}-Player Knockout</b>
              <span className="muted">{state.costs[count === 8 ? 'ko8' : 'ko4'].detail}</span>
            </button>
          ))}
        </div>
        <Modifiers value={mods} onChange={setMods} />
        <button className="btn btn-gold" type="button" disabled={busy} onClick={start}>Draw the bracket</button>
      </div>
    )
  }

  const round = bracket.rounds[bracket.roundIndex]
  const mine = round.find((item) => item.you)
  const prize = bracket.size === 8 ? ['120', '500', '1,200', '3,200'] : ['120', '800', '2,400']
  return (
    <div className="panel stack">
      <div className="row">
        <h2>{roundName(bracket.size, bracket.roundIndex, round.length)} · prize {prize[Math.min(bracket.reached, prize.length - 1)]} coins</h2>
        <button className="btn btn-ghost" type="button" onClick={() => setBracket(null)}>Leave the bracket</button>
      </div>
      <div className="bracket">
        {bracket.rounds.map((items, index) => (
          <div key={index} className="bracket-round">
            <h3>{roundName(bracket.size, index, items.length)}</h3>
            {items.map((match) => (
              <div key={`${match.home.name}-${match.away.name}`} className={`bracket-match ${match.you ? 'you' : ''}`}>
                <span>{match.home.name}{match.played ? ` ${match.you ? match.yourScore : ''}` : ''}</span>
                <span>{match.away.name}</span>
                {match.played && <small>{advancer(match)} advances</small>}
                {!match.you && match.played && <small>{match.homeBest?.title} {match.homeBest?.total} · {match.awayBest?.title} {match.awayBest?.total}</small>}
              </div>
            ))}
          </div>
        ))}
      </div>
      {rip && (
        <OpeningTheater
          key={rip.opening.id}
          opening={rip.opening}
          fast={false}
          vip={state.user.vip}
          onSummary={settleRip}
          onExit={() => setRip(null)}
        />
      )}
      {!rip && mine && !mine.played && (
        <button className="btn btn-gold" type="button" disabled={busy} onClick={playMatch}>Rip your {roundName(bracket.size, bracket.roundIndex, round.length)} box</button>
      )}
      {!rip && mine?.played && (
        <div className="stack">
          <p>{mine.win ? 'You advance.' : 'You are out of the bracket.'} {mine.yourScore.toLocaleString()} – {mine.oppScore.toLocaleString()} vs {mine.away.name}</p>
          <p className="muted">Those cards stayed sealed until you slammed them.</p>
        </div>
      )}
      {bracket.done && <button className="btn btn-gold" type="button" disabled={busy} onClick={finish}>{bracket.champion ? 'Lift the prize' : 'Take the consolation'}</button>}
    </div>
  )
}

function pair(players) {
  const matches = []
  for (let i = 0; i < players.length; i += 2) {
    const home = players[i]
    const away = players[i + 1]
    matches.push({
      home,
      away,
      you: Boolean(home.you || away.you),
      persona: home.you ? away.persona : home.persona,
      name: home.you ? away.name : home.name,
      played: false,
    })
  }
  return matches
}

function winnerOf(match) {
  if (match.you) {
    const user = match.home.you ? match.home : match.away
    const rival = match.home.you ? match.away : match.home
    return match.win ? user : rival
  }
  return (match.homeScore || 0) >= (match.awayScore || 0) ? match.home : match.away
}

function advancer(match) {
  return winnerOf(match).name
}

async function fillSpectators(matches, mods) {
  const next = []
  for (const match of matches) {
    if (match.you || match.played) {
      next.push(match)
      continue
    }
    const sim = await api.simPair({ format: 'hobby', persona: match.away.persona, ...mods })
    next.push({
      ...match,
      played: true,
      homeScore: sim.yourScore,
      awayScore: sim.oppScore,
      homeBest: sim.yourBest,
      awayBest: sim.oppBest,
      win: sim.yourScore >= sim.oppScore,
    })
  }
  return next
}

function best(cards) {
  return [...cards].sort((a, b) => b.score.total - a.score.total)[0]
}

function roundName(size, index, matches) {
  if (matches === 1) return 'Final'
  if (matches === 2) return 'Semifinal'
  if (size === 8 && index === 0) return 'Quarterfinal'
  return 'Round'
}

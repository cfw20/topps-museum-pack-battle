import { useContext, useState } from 'react'
import { api } from './api.js'
import { play } from './audio.js'
import { CardFace, TableContext, Walkout, bannerFor } from './card.jsx'
import { decodeChallenge, encodeChallenge, seededSudden } from './challenge.js'
import { EMPTY_MODS, Modifiers, modifierPills } from './options.jsx'
import { streakBonus } from '../../server/scoring.mjs'

const FORMATS = ['hobby', 'bo3', 'hattrick', 'showdown', 'wager', 'mini-war']

function sum(cards) {
  return (cards || []).reduce((total, card) => total + (card.score?.total || 0), 0)
}

function Formats({ costs, format, setFormat, vip }) {
  return (
    <div className="choices">
      {FORMATS.map((id) => (
        <button key={id} type="button" className={`choice ${format === id ? 'active' : ''}`} onClick={() => setFormat(id)}>
          <b>{costs[id].label}</b>
          <span className="muted">{costs[id].detail}</span>
          <span className="muted">{costText(costs[id], vip)}</span>
        </button>
      ))}
    </div>
  )
}

function costText(cost, vip) {
  if (cost.gems && !cost.energy) return `${cost.gems} gems`
  if (vip && cost.energy) return cost.gems ? `${cost.gems} gems · VIP energy` : 'VIP energy'
  const parts = []
  if (cost.gems) parts.push(`${cost.gems} gems`)
  if (cost.energy) parts.push(`${cost.energy} energy`)
  return parts.join(' ')
}

function Stage({ card, vip, action, onAction, busy }) {
  const [walking, setWalking] = useState(Boolean(card?.walkout))
  if (!card) return null
  const { speed } = useContext(TableContext)
  return (
    <div className="stack">
      <div className="stage-row">
        {walking ? <Walkout card={card} speed={speed} onDone={() => { setWalking(false); play(card.walkout === 'mythic' ? (card.isGrail ? 'grail' : 'mythic') : 'hit') }} /> : <CardFace card={card} vip={vip} slam />}
        {!walking && card.walkout && <div className="hit-banner">{bannerFor(card)}</div>}
      </div>
      {!walking && <button className="btn btn-gold" type="button" disabled={busy} onClick={onAction}>{action}</button>}
    </div>
  )
}

function Emotes({ onSend }) {
  return (
    <div className="row">
      {['🔥', '😱', '💀', '👑'].map((emoji) => (
        <button key={emoji} className="btn" type="button" onClick={() => { play('emote'); onSend(emoji) }}>{emoji}</button>
      ))}
    </div>
  )
}

export function PassAndPlay({ state, celebrate, refresh, setError }) {
  const [format, setFormat] = useState('hattrick')
  const [mods, setMods] = useState(EMPTY_MODS)
  const [guest, setGuest] = useState('Night Guest')
  const [busy, setBusy] = useState(false)
  const [table, setTable] = useState(null)

  async function start() {
    setBusy(true)
    setError('')
    try {
      const entered = await api.enterDuel(format, mods.double)
      const yours = await api.freshOpening(format, { ...mods, neutral: false })
      const theirs = await api.freshOpening(format, { ...mods, neutral: true })
      const size = Math.min(yours.opening.cards.length, theirs.opening.cards.length)
      setTable({
        format,
        mods,
        you: yours.opening.cards.slice(0, size),
        opp: theirs.opening.cards.slice(0, size),
        names: [state.user.name || 'You', guest.trim() || 'Night Guest'],
        main: size,
        n: 0,
        phase: 'you',
        sudden: 0,
        bonus: 0,
        emotes: [],
        result: null,
        user: entered.user,
      })
      if (entered.user) celebrate({ user: entered.user })
    } catch (error) {
      setError(error.message)
    } finally {
      setBusy(false)
    }
  }

  function patch(partial) {
    setTable((current) => ({ ...current, ...partial }))
  }

  async function buzzer() {
    setBusy(true)
    try {
      const guide = await api.guide()
      const bonus = table.bonus || streakBonus(sum(table.you.slice(0, table.main)), state.user.streak, guide.weights)
      const your = sum(table.you) + bonus
      const opp = sum(table.opp)
      if ((table.mods.suddenAlways && table.sudden < 1) || (your === opp && table.sudden < 3)) {
        const extraYou = (await api.sudden(table.mods)).card
        const extraOpp = (await api.sudden(table.mods)).card
        patch({
          you: [...table.you, extraYou],
          opp: [...table.opp, extraOpp],
          n: table.you.length,
          phase: 'you',
          sudden: table.sudden + 1,
          bonus,
        })
        play('charge')
        return
      }
      const result = your === opp ? 'draw' : your > opp ? 'win' : 'loss'
      const data = await api.awardDuel({
        cards: table.you,
        result,
        format: table.format,
        modifier: table.mods,
        score: your,
        oppScore: opp,
        oppName: table.names[1],
        persona: 'pass',
      })
      patch({ phase: 'done', bonus, result, yourScore: your, oppScore: opp })
      play(result === 'win' ? 'win' : result === 'loss' ? 'lose' : 'coin')
      celebrate(data)
      await refresh()
    } catch (error) {
      setError(error.message)
    } finally {
      setBusy(false)
    }
  }

  if (!table) {
    return (
      <div className="panel stack">
        <h2>Pass-and-play</h2>
        <p className="muted">Two players, one device. Rip a card, hand it over, then rip the answer. The gallery on this browser pays the entry and keeps its cards.</p>
        <label className="row">Rival name <input value={guest} maxLength={18} onChange={(event) => setGuest(event.target.value)} /></label>
        <Formats costs={state.costs} format={format} setFormat={setFormat} vip={state.user.vip} />
        <Modifiers value={mods} onChange={setMods} />
        <button className="btn btn-gold" type="button" disabled={busy} onClick={start}>Deal the packs</button>
      </div>
    )
  }

  const yourScore = sum(table.you.slice(0, table.phase === 'you' ? table.n : table.n + 1))
  const oppScore = sum(table.opp.slice(0, table.phase === 'both' || table.phase === 'done' ? table.n + 1 : table.n))
  const width = yourScore + oppScore === 0 ? 50 : (yourScore / (yourScore + oppScore)) * 100
  const last = table.n >= table.you.length - 1 && table.phase === 'both'
  return (
    <div className="panel stack">
      <div className="row">
        <h2>{table.names[0]} vs {table.names[1]}</h2>
        {modifierPills(table.mods).map((pill) => <span className="pill" key={pill}>{pill}</span>)}
        {table.sudden > 0 && <span className="pill">Sudden death {table.sudden}</span>}
        <button className="btn btn-ghost" type="button" onClick={() => { setTable(null); refresh() }}>Leave the table</button>
      </div>
      <div className="tug" aria-label="Score tug of war"><span style={{ width: `${width}%` }} /></div>
      <div className="two">
        <div className="battle-side">
          <p>{table.names[0]} · {(table.yourScore ?? yourScore).toLocaleString()}</p>
          {table.phase === 'you' ? <Stage key={table.you[table.n].uid} card={table.you[table.n]} vip={state.user.vip} busy={busy} action={`Pass to ${table.names[1]}`} onAction={() => patch({ phase: 'cover' })} /> : table.phase === 'cover' ? <p className="muted">Sealed for the handoff.</p> : <CardFace card={table.you[table.n]} vip={state.user.vip} slam />}
        </div>
        <div>
          {table.phase === 'cover' && (
            <div className="stack">
              <p>Hand the device to {table.names[1]}. Their card is still sealed.</p>
              <button className="btn btn-gold" type="button" onClick={() => patch({ phase: 'opp' })}>I'm {table.names[1]}</button>
            </div>
          )}
          {table.phase === 'both' && <p className="muted">Both cards are on the table.</p>}
          {table.phase === 'done' && <p className="summary"><em>{table.result === 'win' ? `${table.names[0]} wins` : table.result === 'loss' ? `${table.names[1]} wins` : 'Draw'}</em>{table.bonus > 0 && <span>Hot streak added {table.bonus.toLocaleString()} pts</span>}</p>}
        </div>
        <div className="battle-side">
          <p>{table.names[1]} · {(table.oppScore ?? oppScore).toLocaleString()}</p>
          {table.phase === 'opp' ? <Stage key={table.opp[table.n].uid} card={table.opp[table.n]} busy={busy} action="Show both cards" onAction={() => patch({ phase: 'both' })} /> : table.phase === 'you' || table.phase === 'cover' ? <p className="muted">Still sealed.</p> : <CardFace card={table.opp[table.n]} slam />}
        </div>
      </div>
      <div className="float-emotes">{table.emotes.slice(-4).map((item, index) => <span key={`${item.emoji}${index}`}>{item.emoji}</span>)}</div>
      <Emotes onSend={(emoji) => patch({ emotes: [...table.emotes, { emoji }] })} />
      {last && <button className="btn btn-gold" type="button" disabled={busy} onClick={buzzer}>Call the buzzer</button>}
      {table.phase === 'both' && !last && <button className="btn btn-gold" type="button" onClick={() => patch({ n: table.n + 1, phase: 'you' })}>Next card</button>}
    </div>
  )
}

export function Challenge({ state, celebrate, refresh, setError }) {
  const [side, setSide] = useState('issue')
  const [format, setFormat] = useState('hattrick')
  const [mods, setMods] = useState(EMPTY_MODS)
  const [busy, setBusy] = useState(false)
  const [pack, setPack] = useState(null)
  const [code, setCode] = useState(sessionStorage.getItem('museum-last-challenge') || '')
  const [paste, setPaste] = useState('')
  const [fight, setFight] = useState(null)
  const [note, setNote] = useState('')

  async function issue() {
    setBusy(true)
    setError('')
    try {
      const entered = await api.enterDuel(format, false)
      const opened = await api.freshOpening(format, { ...mods, double: false, neutral: false })
      const bank = await api.bankOpening(opened.opening.cards, format)
      const guide = await api.guide()
      const seed = crypto.getRandomValues(new Uint32Array(1))[0]
      const next = await encodeChallenge({
        v: 1,
        format,
        surge: mods.surge,
        relicRampage: mods.relicRampage,
        lowNumber: mods.lowNumber,
        legendBoost: mods.legendBoost,
        suddenAlways: mods.suddenAlways,
        double: mods.double,
        name: state.user.name || 'Curator',
        streak: state.user.streak,
        seed,
        weights: guide.weights,
        cards: opened.opening.cards,
      })
      sessionStorage.setItem('museum-last-challenge', next)
      setCode(next)
      setPack({ cards: opened.opening.cards, n: -1, seen: false })
      celebrate({ ...bank, user: bank.user || entered.user })
      await refresh()
    } catch (error) {
      setError(error.message)
    } finally {
      setBusy(false)
    }
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText(code)
      setNote('Challenge code copied.')
    } catch {
      setNote('Select the code and copy it.')
    }
  }

  async function answer() {
    setBusy(true)
    setError('')
    try {
      const decoded = await decodeChallenge(paste || code)
      const entered = await api.enterDuel(decoded.format, Boolean(decoded.double))
      const opened = await api.freshOpening(decoded.format, {
        surge: Boolean(decoded.surge),
        relicRampage: Boolean(decoded.relicRampage),
        lowNumber: Boolean(decoded.lowNumber),
        legendBoost: Boolean(decoded.legendBoost),
        suddenAlways: Boolean(decoded.suddenAlways),
        neutral: false,
      })
      const size = Math.min(decoded.cards.length, opened.opening.cards.length)
      setFight({
        code: { ...decoded, cards: decoded.cards.slice(0, size) },
        mine: opened.opening.cards.slice(0, size),
        main: size,
        n: 0,
        phase: 'you',
        sudden: 0,
        bonus: 0,
        theirBonus: 0,
        result: null,
      })
      if (entered.user) celebrate({ user: entered.user })
    } catch (error) {
      setError(error.message)
    } finally {
      setBusy(false)
    }
  }

  async function answerBuzzer() {
    setBusy(true)
    try {
      const guide = await api.guide()
      const myBonus = fight.bonus || streakBonus(sum(fight.mine.slice(0, fight.main)), state.user.streak, guide.weights)
      const theirMain = sum(fight.code.cards.slice(0, fight.main))
      const theirBonus = fight.theirBonus || streakBonus(theirMain, fight.code.streak || 0, fight.code.weights || guide.weights)
      const mine = sum(fight.mine) + myBonus
      const theirs = sum(fight.code.cards) + theirBonus
      const modsNow = {
        surge: Boolean(fight.code.surge),
        relicRampage: Boolean(fight.code.relicRampage),
        lowNumber: Boolean(fight.code.lowNumber),
        legendBoost: Boolean(fight.code.legendBoost),
      }
      if ((fight.code.suddenAlways && fight.sudden < 1) || (mine === theirs && fight.sudden < 3)) {
        const extraYou = (await api.sudden(modsNow)).card
        const extraThem = seededSudden(fight.code, fight.sudden + 1)
        setFight({
          ...fight,
          mine: [...fight.mine, extraYou],
          code: { ...fight.code, cards: [...fight.code.cards, extraThem] },
          n: fight.mine.length,
          phase: 'you',
          sudden: fight.sudden + 1,
          bonus: myBonus,
          theirBonus,
        })
        play('charge')
        return
      }
      const result = mine === theirs ? 'draw' : mine > theirs ? 'win' : 'loss'
      const data = await api.awardDuel({
        cards: fight.mine,
        result,
        format: fight.code.format,
        modifier: {
          surge: Boolean(fight.code.surge),
          double: Boolean(fight.code.double),
          relicRampage: Boolean(fight.code.relicRampage),
          lowNumber: Boolean(fight.code.lowNumber),
          legendBoost: Boolean(fight.code.legendBoost),
          suddenAlways: Boolean(fight.code.suddenAlways),
        },
        score: mine,
        oppScore: theirs,
        oppName: fight.code.name,
        persona: 'challenge',
      })
      setFight({ ...fight, phase: 'done', bonus: myBonus, theirBonus, result, mineScore: mine, theirScore: theirs })
      play(result === 'win' ? 'win' : result === 'loss' ? 'lose' : 'coin')
      celebrate(data)
      await refresh()
    } catch (error) {
      setError(error.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="stack">
      <div className="tabs">
        <button type="button" className={`btn ${side === 'issue' ? 'btn-gold' : ''}`} onClick={() => { setSide('issue'); setFight(null) }}>Issue a challenge</button>
        <button type="button" className={`btn ${side === 'answer' ? 'btn-gold' : ''}`} onClick={() => setSide('answer')}>Answer a code</button>
      </div>
      {side === 'issue' && !pack && (
        <div className="panel stack">
          <h2>Challenge code</h2>
          <p className="muted">Rip your pack, then send the code. A friend pastes it on their own phone and rips against your locked cards.</p>
          <Formats costs={state.costs} format={format} setFormat={setFormat} vip={state.user.vip} />
          <Modifiers value={mods} onChange={setMods} />
          <button className="btn btn-gold" type="button" disabled={busy} onClick={issue}>Rip and lock a code</button>
          {code && <p className="muted">A previous code is still in this tab. Open Answer a code to use it, or issue a new one.</p>}
        </div>
      )}
      {side === 'issue' && pack && (
        <div className="panel stack">
          <h2>Your locked pack</h2>
          {pack.n < 0 && <button className="seal" type="button" onClick={() => { play('tear'); setPack({ ...pack, n: 0, seen: false }) }}><strong>Break the seal</strong></button>}
          {pack.n >= 0 && !pack.seen && (
            <Stage key={pack.cards[pack.n].uid} card={pack.cards[pack.n]} vip={state.user.vip} action={pack.n >= pack.cards.length - 1 ? 'Show the code' : 'Next card'} onAction={() => {
              if (pack.n >= pack.cards.length - 1) setPack({ ...pack, seen: true })
              else setPack({ ...pack, n: pack.n + 1 })
            }} />
          )}
          {pack.seen && (
            <div className="stack">
              <p>Pack total {sum(pack.cards).toLocaleString()}. Send this code. Scores travel with it, including your hot streak of {state.user.streak}.</p>
              <textarea className="codebox" readOnly value={code} />
              <div className="row">
                <button className="btn btn-gold" type="button" onClick={copy}>Copy code</button>
                <button className="btn" type="button" onClick={() => { setPaste(code); setSide('answer') }}>Answer on this device</button>
                <button className="btn btn-ghost" type="button" onClick={() => setPack(null)}>Issue another</button>
              </div>
              {note && <p>{note}</p>}
            </div>
          )}
        </div>
      )}
      {side === 'answer' && !fight && (
        <div className="panel stack">
          <h2>Answer a challenge</h2>
          <p className="muted">Paste a friend's code. You rip a fresh pack against the cards locked inside it.</p>
          <textarea className="codebox" value={paste} placeholder="MB1...." onChange={(event) => setPaste(event.target.value)} />
          <button className="btn btn-gold" type="button" disabled={busy || !paste.trim()} onClick={answer}>Rip against this code</button>
        </div>
      )}
      {fight && (
        <div className="panel stack">
          <div className="row">
            <h2>You vs {fight.code.name}</h2>
            {modifierPills(fight.code).map((pill) => <span className="pill" key={pill}>{pill}</span>)}
            {fight.sudden > 0 && <span className="pill">Sudden death {fight.sudden}</span>}
            <button className="btn btn-ghost" type="button" onClick={() => { setFight(null); refresh() }}>Leave</button>
          </div>
          <div className="two">
            <div className="battle-side">
              <p>You · {(fight.mineScore ?? sum(fight.mine.slice(0, fight.phase === 'you' ? fight.n : fight.n + 1))).toLocaleString()}</p>
              {fight.phase === 'you' ? <Stage key={fight.mine[fight.n].uid} card={fight.mine[fight.n]} vip={state.user.vip} busy={busy} action="Reveal their card" onAction={() => setFight({ ...fight, phase: 'both' })} /> : <CardFace card={fight.mine[fight.n]} vip={state.user.vip} slam />}
            </div>
            <p className="muted">{fight.phase === 'you' ? 'Your card first.' : 'Their locked card answers.'}</p>
            <div className="battle-side">
              <p>{fight.code.name} · {(fight.theirScore ?? sum(fight.code.cards.slice(0, fight.phase === 'both' || fight.phase === 'done' ? fight.n + 1 : fight.n))).toLocaleString()}</p>
              {(fight.phase === 'both' || fight.phase === 'done') && <CardFace card={fight.code.cards[fight.n]} slam />}
            </div>
          </div>
          {fight.phase === 'both' && fight.n < fight.mine.length - 1 && <button className="btn btn-gold" type="button" onClick={() => setFight({ ...fight, n: fight.n + 1, phase: 'you' })}>Next card</button>}
          {fight.phase === 'both' && fight.n >= fight.mine.length - 1 && <button className="btn btn-gold" type="button" disabled={busy} onClick={answerBuzzer}>Call the buzzer</button>}
          {fight.phase === 'done' && <p className="summary"><em>{fight.result === 'win' ? 'You win' : fight.result === 'loss' ? `${fight.code.name} wins` : 'Draw'}</em>{fight.bonus > 0 && <span>Your hot streak added {fight.bonus.toLocaleString()} pts</span>}</p>}
        </div>
      )}
    </div>
  )
}

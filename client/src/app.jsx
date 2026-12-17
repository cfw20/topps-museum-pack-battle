import { useEffect, useMemo, useRef, useState } from 'react'
import { api, isLive } from './api.js'
import { Challenge, PassAndPlay } from './duel.jsx'
import { isMuted, play, setMuted } from './audio.js'
import { CardFace, TableContext, burst } from './card.jsx'
import { Gallery } from './gallery.jsx'
import { Inspect } from './inspect.jsx'
import { ClubPicker } from './options.jsx'
import { FastToggle, PackPicker } from './packs.jsx'
import { ManualCard, OpeningTheater, PackSeal } from './reveal.jsx'
import { HallOfFame, LeaderTables } from './scores.jsx'
import { Tournament } from './tournament.jsx'

const NAV = [
  ['studio', 'Studio'],
  ['gallery', 'Card Gallery'],
  ['battle', 'Battle'],
  ['knockout', 'Knockouts'],
  ['scores', 'High Scores'],
  ['rooms', 'Real People'],
  ['vault', 'Vault'],
  ['salon', 'Salon'],
  ['store', 'Store'],
]

export default function App() {
  const [state, setState] = useState(null)
  const [view, setView] = useState('studio')
  const [error, setError] = useState('')
  const [toasts, setToasts] = useState([])
  const [muted, setMuteState] = useState(isMuted())
  const [opening, setOpening] = useState(null)
  const [draftName, setDraftName] = useState('')
  const [banner, setBanner] = useState(null)
  const [frozenUser, setFrozenUser] = useState(null)
  const [inspect, setInspect] = useState(null)
  const userRef = useRef(null)
  const pendingOpening = useRef(null)
  const scoresReleased = useRef(false)

  function push(text) {
    const id = Math.random().toString(36).slice(2)
    setToasts((list) => [...list, { id, text }])
    setTimeout(() => setToasts((list) => list.filter((item) => item.id !== id)), 4200)
  }
  function applyCelebrate(payload) {
    if (!payload) return
    if (payload.user) setState((current) => ({ ...current, user: payload.user, nameplates: payload.nameplates || current?.nameplates }))
    for (const item of payload.unlocked || []) push(`${item.text} · +${item.coins} coins`)
    for (const jack of payload.jackpots || []) {
      push(`${jack.player} spelled. Vault jackpot.`)
      play('grail')
      burst('#fff1b8')
    }
    if (payload.payout?.coins) push(`+${payload.payout.coins} coins`)
    if (payload.item?.sandbox) push('Sandbox gems added. No charge.')
    if (payload.records?.length) {
      setBanner(payload.records)
      play('win')
    }
  }
  function celebrate(payload) {
    if (!payload) return
    if (payload.opening) {
      pendingOpening.current = payload
      scoresReleased.current = false
      setFrozenUser((current) => current || userRef.current)
      setOpening(payload.opening)
      setView('studio')
      return
    }
    applyCelebrate(payload)
  }
  function revealScores() {
    if (scoresReleased.current) return
    const payload = pendingOpening.current
    if (!payload) return
    scoresReleased.current = true
    setFrozenUser(null)
    applyCelebrate(payload)
  }
  function finishOpening() {
    revealScores()
    pendingOpening.current = null
    scoresReleased.current = false
    setFrozenUser(null)
    setOpening(null)
    refresh()
  }
  async function refresh() {
    const next = await api.state()
    setState(next)
    return next
  }
  useEffect(() => {
    refresh().catch((err) => setError(err.message))
  }, [])
  useEffect(() => {
    if (state?.user?.name) setDraftName((current) => current || state.user.name)
  }, [state?.user?.name])

  if (!state) {
    return <main className="app"><p className="view">The gallery lights are coming up…</p>{error && <p className="error-bar view">{error}</p>}</main>
  }

  const user = state.user
  userRef.current = user
  const shownUser = frozenUser || user
  return (
    <TableContext.Provider value={{ speed: 'dramatic', sleeve: shownUser.sleeve || 'obsidian', vip: shownUser.vip, inspect: setInspect }}>
    <main className="app">
      <header className="topbar">
        <div className="brand">
          <small>2025–26 UEFA Club Competitions</small>
          <strong>Museum Pack Battle</strong>
          <form className="name-edit" onSubmit={async (event) => {
            event.preventDefault()
            try {
              const data = await api.rename(draftName)
              setState((current) => ({ ...current, user: data.user }))
              push('Gallery name saved')
            } catch (err) {
              setError(err.message)
            }
          }}>
            <input aria-label="Gallery name" value={draftName} maxLength={18} onChange={(event) => setDraftName(event.target.value)} />
          </form>
        </div>
        <div className="balances">
          <button type="button" className="pill best-pill" onClick={() => { setView('scores'); setError('') }}>
            Best {(shownUser.highs?.pack || shownUser.bestPack || 0).toLocaleString()}
          </button>
          <span className="pill">{shownUser.coins.toLocaleString()} coins</span>
          <span className="pill">{shownUser.gems} gems</span>
          <span className="pill">{shownUser.vip ? 'Energy ∞' : `${shownUser.energy}/${shownUser.energyMax} energy`}</span>
          <span className="pill">Streak {shownUser.streak}</span>
          {shownUser.vip && <span className="pill">VIP</span>}
          {(user.lab || !isLive()) && <span className="pill">Owner</span>}
          {!isLive() && <span className="pill">Saved in this browser</span>}
          <button type="button" className="mute pill" aria-pressed={muted} onClick={() => { const next = !muted; setMuted(next); setMuteState(next) }}>
            {muted ? 'Sound off' : 'Sound on'}
          </button>
        </div>
      </header>
      <nav className="nav view">
        {NAV.map(([id, label]) => (
          <button key={id} type="button" className={view === id ? 'active' : ''} onClick={() => { setView(id); setError('') }}>{label}</button>
        ))}
        {(user.lab || !isLive()) && <button type="button" className={view === 'lab' ? 'active' : ''} onClick={() => setView('lab')}>Owner Lab</button>}
      </nav>
      {banner?.length > 0 && (
        <div className="high-banner" role="status">
          <div>
            <strong>NEW HIGH SCORE!</strong>
            <div>{banner.map((record) => `${record.label} · ${Number(record.score || 0).toLocaleString()}`).join('  ·  ')}</div>
          </div>
          <button type="button" className="btn" onClick={() => setBanner(null)} aria-label="Dismiss high score">Close</button>
        </div>
      )}
      {error && <div className="view"><div className="error-bar">{error}</div></div>}
      <section className="view">
        {view === 'studio' && <Studio state={{ ...state, user: shownUser }} setError={setError} celebrate={celebrate} refresh={refresh} opening={opening} onSummary={revealScores} onExit={finishOpening} />}
        {view === 'gallery' && <Gallery />}
        {view === 'battle' && <Battle state={state} setError={setError} celebrate={celebrate} refresh={refresh} />}
        {view === 'knockout' && <Tournament state={state} celebrate={celebrate} refresh={refresh} setError={setError} />}
        {view === 'scores' && <Scores state={{ ...state, user: shownUser }} setError={setError} />}
        {view === 'rooms' && <Rooms state={state} live={isLive()} setError={setError} celebrate={celebrate} refresh={refresh} />}
        {view === 'vault' && <Vault user={user} celebrate={celebrate} refresh={refresh} />}
        {view === 'salon' && <Salon user={shownUser} costs={state.costs} celebrate={celebrate} refresh={refresh} setError={setError} />}
        {view === 'store' && <Store state={state} setError={setError} celebrate={celebrate} refresh={refresh} />}
        {view === 'lab' && (user.lab || !isLive()) && <Lab setError={setError} celebrate={celebrate} refresh={refresh} push={push} />}
      </section>
      <footer className="footer">Unofficial fan game. Not affiliated with Topps, Fanatics, UEFA, or the players. Purchases are a sandbox preview. No real money is charged. On GitHub Pages the gallery is saved in this browser.</footer>
      <div className="toast-stack">{toasts.map((toast) => <div className="toast" key={toast.id}>{toast.text}</div>)}</div>
      {inspect && <Inspect card={inspect} onClose={() => setInspect(null)} />}
    </main>
    </TableContext.Provider>
  )
}

function Studio({ state, setError, celebrate, refresh, opening, onSummary, onExit }) {
  const [format, setFormat] = useState('hobby')
  const [club, setClub] = useState(state.clubs?.[0] || '')
  const [clubs, setClubs] = useState([])
  const [busy, setBusy] = useState(false)
  const [fast, setFast] = useState(localStorage.getItem('museum-fast') === '1')
  const studioIds = Object.keys(state.costs).filter((id) => id !== 'ko4' && id !== 'ko8')
  const closest = [...(state.nameplates || [])].sort((a, b) => (b.have.length / b.letters.length) - (a.have.length / a.letters.length))[0]
  async function rip() {
    setBusy(true)
    setError('')
    try {
      if (format === 'pyt' && clubs.length < 1) throw new Error('Pick 1–3 clubs before the break')
      celebrate(await api.rip(format, {
        club: format === 'club' ? club : undefined,
        clubs: format === 'pyt' ? clubs : undefined,
      }))
      await refresh()
    } catch (error) {
      setError(error.message)
    } finally {
      setBusy(false)
    }
  }
  return (
    <div className="layout">
      <div className="panel theater">
        <div className="row">
          <h2>Break a case</h2>
          <span className="muted">Every hobby box has exactly 4 numbered cards.</span>
          <FastToggle fast={fast} setFast={setFast} />
        </div>
        <PackPicker costs={state.costs} ids={studioIds} format={format} setFormat={setFormat} vip={state.user.vip} tokens={state.user.htTokens} clubs={state.clubs} club={club} setClub={setClub} />
        {format === 'pyt' && <ClubPicker clubs={state.clubs || []} selected={clubs} onChange={setClubs} />}
        {!opening && <button className="btn btn-gold" type="button" disabled={busy} onClick={rip}>{busy ? 'Cutting the seal…' : 'Buy the pack'}</button>}
        {opening && <OpeningTheater key={opening.id} opening={opening} fast={fast} vip={state.user.vip} onSummary={onSummary} onExit={onExit} />}
      </div>
      <aside className="stack">
        <div className="panel">
          <h3>Base set</h3>
          <strong>{state.user.baseOwned}/100</strong>
          <div className="tug"><span style={{ width: `${state.user.baseOwned}%` }} /></div>
          <p className="muted">{state.user.dupes} duplicate base cards for the fusion desk.</p>
        </div>
        <div className="panel">
          <h3>Night desk</h3>
          {state.user.dailyReady ? <button className="btn btn-gold" type="button" onClick={() => api.daily().then((data) => refresh(data)).catch((error) => setError(error.message))}>Claim 700 coins</button> : <p className="muted">Daily bonus claimed.</p>}
          <p>Hot streak {state.user.streak}. It pays at the battle buzzer.</p>
          {closest && <p className="muted">Nameplate chase: {closest.name} {closest.have.length}/{closest.letters.length}</p>}
        </div>
        <Missions user={state.user} onClaim={async (id) => { try { celebrate(await api.claim(id)); await refresh() } catch (error) { setError(error.message) } }} />
      </aside>
    </div>
  )
}

function Battle({ state, setError, celebrate, refresh }) {
  const [persona, setPersona] = useState('gallery')
  const [format, setFormat] = useState('hobby')
  const [club, setClub] = useState(state.clubs?.[0] || '')
  const [clubs, setClubs] = useState([])
  const [surge, setSurge] = useState(false)
  const [double, setDouble] = useState(false)
  const [battle, setBattle] = useState(null)
  const [yourCard, setYourCard] = useState(null)
  const [oppCard, setOppCard] = useState(null)
  const [yourShown, setYourShown] = useState(false)
  const [oppShown, setOppShown] = useState(false)
  const [sealed, setSealed] = useState(true)
  const [gold, setGold] = useState(false)
  const [busy, setBusy] = useState(false)
  const [scores, setScores] = useState({ your: 0, opp: 0 })
  const [note, setNote] = useState('Pick a rival.')
  const [fast, setFast] = useState(localStorage.getItem('museum-fast') === '1')
  const pending = useRef(null)
  const battleIds = Object.keys(state.costs).filter((id) => state.costs[id].battle)

  async function start() {
    setError('')
    setBusy(true)
    try {
      if (format === 'pyt' && clubs.length < 1) throw new Error('Pick 1–3 clubs before the break')
      const data = await api.ai({ persona, format, surge, double, club: format === 'club' ? club : undefined, clubs: format === 'pyt' ? clubs : [] })
      setBattle(data.battle)
      setYourCard(null)
      setOppCard(null)
      setYourShown(false)
      setOppShown(false)
      setSealed(true)
      setGold(false)
      setScores({ your: 0, opp: 0 })
      setNote(`${data.battle.oppName} is across the table. Slam the seal.`)
      if (data.user) await refresh()
    } catch (error) {
      setError(error.message)
    } finally {
      setBusy(false)
    }
  }
  async function rip() {
    setBusy(true)
    try {
      const data = await api.next(battle.id)
      pending.current = data
      setYourCard(data.yourCard)
      setOppCard(data.oppCard)
      setYourShown(false)
      setOppShown(false)
      setBattle(data.battle)
      setNote(data.nextIsFinal ? 'Final card. Slam it when you are ready.' : 'Your card is face down.')
    } catch (error) {
      setError(error.message)
      setSealed(true)
    } finally {
      setBusy(false)
    }
  }
  function showOpp() {
    const payload = pending.current
    setOppShown(true)
    if (payload?.oppCard?.flags?.museumGold) setGold(true)
    if (!payload) return
    setScores({ your: payload.battle.yourScore, opp: payload.battle.oppScore })
    setNote(payload.battle.reaction)
  }
  async function close() {
    setBusy(true)
    try {
      const data = await api.close(battle.id)
      setBattle(data.battle)
      setScores({ your: data.battle.yourScore, opp: data.battle.oppScore })
      if (data.sudden) {
        setNote('Sudden death. One more card.')
        play('charge')
      } else {
        setNote(data.result === 'win' ? 'The gallery is yours.' : data.result === 'draw' ? 'Split decision.' : 'They take the wall.')
        play(data.result === 'win' ? 'win' : 'lose')
        celebrate(data)
        await refresh()
      }
    } catch (error) {
      setError(error.message)
    } finally {
      setBusy(false)
    }
  }
  async function emote(emoji) {
    play('emote')
    const data = await api.emote(battle.id, emoji)
    setBattle(data.battle)
  }
  const width = scores.your + scores.opp === 0 ? 50 : (scores.your / (scores.your + scores.opp)) * 100
  const caughtUp = battle && battle.reveal >= battle.total && battle.phase !== 'done'
  return (
    <div className="stack">
      {!battle && (
        <div className="panel stack">
          <h2>Battle a rival</h2>
          <div className="personas" style={{ gridTemplateColumns: 'repeat(4, minmax(0,1fr))' }}>
            {state.personas.map((item) => (
              <button key={item.id} className={`persona ${persona === item.id ? 'active' : ''}`} type="button" onClick={() => setPersona(item.id)}>
                <b>{item.name}</b><span className="muted">{item.title}</span>
              </button>
            ))}
          </div>
          <PackPicker costs={state.costs} ids={battleIds} format={format} setFormat={setFormat} vip={state.user.vip} clubs={state.clubs} club={club} setClub={setClub} />
          {format === 'pyt' && <ClubPicker clubs={state.clubs || []} selected={clubs} onChange={setClubs} />}
          <label><input type="checkbox" checked={surge} onChange={(event) => setSurge(event.target.checked)} /> Rookie Surge · rookies score ×1.5</label>
          <label><input type="checkbox" checked={double} onChange={(event) => setDouble(event.target.checked)} /> Double-or-Nothing · stake 800 coins</label>
          <button className="btn btn-gold" type="button" disabled={busy} onClick={start}>Open the battle</button>
        </div>
      )}
      {battle && (
        <div className="panel stack">
          <div className="row">
            <h2>{battle.oppName}</h2>
            <span className="muted">{battle.oppTitle}</span>
            {battle.modifier.surge && <span className="pill">Rookie Surge</span>}
            {battle.modifier.double && <span className="pill">Double or nothing</span>}
            {battle.phase === 'sudden' && <span className="pill">Sudden death</span>}
            {battle.streak > 0 && <span className="pill">Hot streak ×{battle.streak} pays at the buzzer</span>}
            <FastToggle fast={fast} setFast={setFast} />
          </div>
          {gold && <div className="jackpot-banner" role="status">MUSEUM GOLD JACKPOT BOX! (8 AUTOS)</div>}
          {sealed && <PackSeal title={`${battle.oppName} is waiting`} detail="Slam the seal, then slam each card" fast={fast} tearing={false} onSlam={() => { play('crinkle'); play('thud'); setSealed(false); rip() }} onTorn={() => {}} />}
          {!sealed && (
          <div className="two">
            <div className="battle-side">
              <p>You · {scores.your.toLocaleString()}</p>
              {yourCard ? <ManualCard key={yourCard.uid} card={yourCard} vip={state.user.vip} fast={fast} onShown={() => { setYourShown(true); setNote('Slam their card.'); if (yourCard.flags?.museumGold) setGold(true) }} /> : <p className="muted">Slam the seal to deal.</p>}
            </div>
            <div>
              <div className="tug" aria-label="Score tug of war"><span style={{ width: `${width}%` }} /></div>
              <p className="muted">{note}</p>
            </div>
            <div className="battle-side">
              <p>{battle.oppName} · {scores.opp.toLocaleString()}</p>
              {yourShown && oppCard ? <ManualCard key={oppCard.uid} card={oppCard} fast={fast} onShown={showOpp} /> : <p className="muted">Their card stays sealed.</p>}
            </div>
          </div>
          )}
          <div className="float-emotes">{(battle.emotes || []).slice(-4).map((item, index) => <span key={`${item.at}${index}`}>{item.emoji}</span>)}</div>
          <div className="row">
            {battle.phase !== 'done' && !caughtUp && yourShown && oppShown && <button className="btn btn-gold" type="button" disabled={busy} onClick={rip}>Draw next card</button>}
            {caughtUp && yourShown && oppShown && <button className="btn btn-gold" type="button" disabled={busy} onClick={close}>Call the buzzer</button>}
            {battle.phase !== 'done' && ['🔥', '😱', '💀', '👑'].map((emoji) => (
              <button key={emoji} className="btn emote-bar" type="button" onClick={() => emote(emoji)}>{emoji}</button>
            ))}
            <button className="btn btn-ghost" type="button" onClick={() => { setBattle(null); refresh() }}>Leave the table</button>
          </div>
          {battle.result && <p className="summary"><em>{battle.result}</em>{battle.bonus > 0 && <span>Hot streak added {battle.bonus.toLocaleString()} pts</span>}</p>}
        </div>
      )}
    </div>
  )
}

function Rooms({ state, live, setError, celebrate, refresh }) {
  const [mode, setMode] = useState('pass')
  return (
    <div className="stack">
      <div className="tabs">
        <button type="button" className={`btn ${mode === 'pass' ? 'btn-gold' : ''}`} onClick={() => setMode('pass')}>Pass-and-play</button>
        <button type="button" className={`btn ${mode === 'code' ? 'btn-gold' : ''}`} onClick={() => setMode('code')}>Challenge code</button>
        {live && <button type="button" className={`btn ${mode === 'live' ? 'btn-gold' : ''}`} onClick={() => setMode('live')}>Live room</button>}
      </div>
      {mode === 'pass' && <PassAndPlay state={state} celebrate={celebrate} refresh={refresh} setError={setError} />}
      {mode === 'code' && <Challenge state={state} celebrate={celebrate} refresh={refresh} setError={setError} />}
      {mode === 'live' && live && <LiveRooms state={state} setError={setError} celebrate={celebrate} refresh={refresh} />}
    </div>
  )
}

function LiveRooms({ state, setError, celebrate, refresh }) {
  const [rooms, setRooms] = useState([])
  const [room, setRoom] = useState(null)
  const [code, setCode] = useState('')
  const [format, setFormat] = useState('hobby')
  const [club, setClub] = useState(state.clubs?.[0] || '')
  const [surge, setSurge] = useState(false)
  const [doubleDown, setDoubleDown] = useState(false)
  const [shownUid, setShownUid] = useState('')
  const [notice, setNotice] = useState('')
  const battleIds = Object.keys(state.costs).filter((id) => state.costs[id].battle)

  async function load() {
    setRooms((await api.rooms()).rooms)
  }
  useEffect(() => { load().catch((error) => setError(error.message)) }, [])
  useEffect(() => {
    if (!room?.id || room.phase === 'done') return undefined
    const timer = setInterval(() => {
      api.room(room.id).then((data) => setRoom(data.room)).catch(() => {})
    }, 1000)
    return () => clearInterval(timer)
  }, [room?.id, room?.phase])
  async function act(fn) {
    setError('')
    try {
      const data = await fn()
      if (data && Object.prototype.hasOwnProperty.call(data, 'room')) {
        const still = data.room?.players?.some((player) => player.you)
        setRoom(still ? data.room : null)
      }
      celebrate(data)
      await refresh()
      await load()
    } catch (error) {
      setError(error.message)
    }
  }
  useEffect(() => {
    if (room?.phase === 'done') refresh().catch(() => {})
  }, [room?.phase])

  if (!room) {
    return (
      <div className="layout">
        <div className="panel stack">
          <h2>Open a private room</h2>
          {notice && <p className="sandbox">{notice}</p>}
          <PackPicker costs={state.costs} ids={battleIds} format={format} setFormat={setFormat} vip={state.user.vip} clubs={state.clubs} club={club} setClub={setClub} />
          <label><input type="checkbox" checked={surge} onChange={(event) => setSurge(event.target.checked)} /> Rookie Surge</label>
          <label><input type="checkbox" checked={doubleDown} onChange={(event) => setDoubleDown(event.target.checked)} /> Double-or-Nothing</label>
          <button className="btn btn-gold" type="button" onClick={() => act(() => api.createRoom({ format, surge, double: doubleDown, listed: true, club: format === 'club' ? club : undefined }))}>Create room</button>
          <div className="row">
            <input value={code} onChange={(event) => setCode(event.target.value.toUpperCase())} placeholder="Room code" maxLength={6} />
            <button className="btn" type="button" onClick={() => act(() => api.join(code))}>Join code</button>
          </div>
        </div>
        <div className="panel">
          <h3>Open rooms</h3>
          {rooms.length === 0 && <p className="muted">The floor is quiet.</p>}
          {rooms.map((item) => (
            <div className="mission" key={item.id}>
              <span><b>{item.code}</b> · {item.host} · {item.format} · {item.players}/4</span>
              <button className="btn" type="button" onClick={() => act(() => api.join(item.code))}>Join</button>
            </div>
          ))}
        </div>
      </div>
    )
  }

  const me = room.players.find((player) => player.you)
  const others = room.players.filter((player) => !player.you)
  const last = me?.cards?.at(-1)
  const faceUp = Boolean(last && shownUid === last.uid)
  const yourScore = faceUp || !last ? (me?.score || 0) : Math.max(0, (me?.score || 0) - (last.score?.total || 0))
  const oppScore = others.reduce((sum, player) => sum + player.score, 0)
  const width = yourScore + oppScore === 0 ? 50 : (yourScore / (yourScore + oppScore)) * 100
  return (
    <div className="panel stack">
      <div className="row">
        <h2>Room {room.code}</h2>
        <span className="pill">{room.phase}</span>
        {room.modifier?.surge && <span className="pill">Rookie Surge</span>}
        {room.modifier?.double && <span className="pill">Double or nothing</span>}
        <button className="btn btn-ghost" type="button" onClick={async () => {
          if (room.phase === 'done' || me?.forfeit) {
            setRoom(null)
            return
          }
          const live = room.phase !== 'lobby'
          try {
            const data = await api.leave(room.id)
            celebrate(data)
            await refresh()
            await load()
            setRoom(null)
            setNotice(live ? 'You forfeited the room. Unrevealed cards stay sealed, and the rival keeps the table.' : '')
          } catch (error) {
            setError(error.message)
          }
        }}>{room.phase === 'lobby' || room.phase === 'done' || me?.forfeit ? 'Back to the floor' : 'Forfeit and leave'}</button>
      </div>
      <p className="muted">Share the code. Ready up once a rival is in the room. Cards stay hidden until each player rips them.</p>
      {room.phase === 'lobby' && (
        <button className="btn btn-gold" type="button" onClick={() => act(() => api.ready(room.id))}>{me?.ready ? 'Unready' : 'Ready'}</button>
      )}
      <div className="tug"><span style={{ width: `${width}%` }} /></div>
      <div className="two">
        <div>
          <p>{me?.name} · {yourScore.toLocaleString()}</p>
          {last && !faceUp && <ManualCard key={last.uid} card={last} vip={state.user.vip} fast={localStorage.getItem('museum-fast') === '1'} onShown={() => setShownUid(last.uid)} />}
          {last && faceUp && <CardFace card={last} vip={state.user.vip} slam />}
          {!last && room.phase !== 'lobby' && <p className="muted">Draw a card. It stays face down until you slam it.</p>}
          {last?.flags?.museumGold && faceUp && <div className="jackpot-banner">MUSEUM GOLD JACKPOT BOX! (8 AUTOS)</div>}
          {room.phase !== 'lobby' && room.phase !== 'done' && me && me.reveal < me.total && (faceUp || !last) && (
            <button className="btn btn-gold" type="button" onClick={() => act(() => api.advance(room.id))}>Draw your next card</button>
          )}
        </div>
        <div className="float-emotes">
          {room.players.map((player) => player.emote ? <span key={player.emote.id}>{player.emote.emoji}</span> : null)}
        </div>
        <div>
          {others.map((player) => (
            <div key={player.id}>
              <p>{player.name} · {player.score.toLocaleString()} · {player.reveal}/{player.total || '–'}</p>
              <CardFace card={player.cards?.at(-1)} slam />
            </div>
          ))}
          {others.length === 0 && <p className="muted">Waiting for a rival.</p>}
        </div>
      </div>
      {room.phase !== 'lobby' && (
        <div className="row">
          {['🔥', '😱', '💀', '👑'].map((emoji) => <button key={emoji} className="btn" type="button" onClick={() => act(() => api.roomEmote(room.id, emoji))}>{emoji}</button>)}
        </div>
      )}
      {room.phase === 'sudden' && <p className="pill">Sudden death. The leaders rip one more card.</p>}
      {room.phase === 'done' && <p className="summary"><em>{room.winnerIds?.includes(state.user.id) ? (room.winnerIds.length > 1 ? 'Draw' : 'You win') : 'They take it'}</em></p>}
      <div className="row">{room.players.map((player) => <span key={player.id} className="pill">{player.name}{player.ready ? ' · ready' : ''}{player.host ? ' · host' : ''}</span>)}</div>
    </div>
  )
}

function Vault({ user, celebrate, refresh }) {
  const [cards, setCards] = useState([])
  const [nameplates, setNameplates] = useState([])
  const [tab, setTab] = useState('binder')
  const [query, setQuery] = useState('')
  const [subset, setSubset] = useState('all')
  const [rarity, setRarity] = useState('all')
  const [mode, setMode] = useState('parallel')
  const [message, setMessage] = useState('')
  async function load() {
    const [vault, plates] = await Promise.all([api.vault(), api.nameplates()])
    setCards(vault.cards)
    setNameplates(plates.nameplates)
  }
  useEffect(() => { load().catch((error) => setMessage(error.message)) }, [])
  const subsets = useMemo(() => ['all', ...new Set(cards.map((card) => card.subsetName))], [cards])
  const filtered = cards.filter((card) => {
    if (subset !== 'all' && card.subsetName !== subset) return false
    if (rarity !== 'all' && card.rarity !== rarity) return false
    if (query && !`${card.title} ${card.subsetName} ${card.parallel}`.toLowerCase().includes(query.toLowerCase())) return false
    return true
  })
  return (
    <div className="stack">
      <div className="tabs">
        {['binder', 'fusion', 'names'].map((id) => <button key={id} className={`btn ${tab === id ? 'btn-gold' : ''}`} type="button" onClick={() => setTab(id)}>{id === 'names' ? 'Nameplates' : id[0].toUpperCase() + id.slice(1)}</button>)}
      </div>
      {message && <div className="error-bar">{message}</div>}
      {tab === 'binder' && (
        <div className="panel">
          <div className="filters">
            <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search player or set" />
            <select value={subset} onChange={(event) => setSubset(event.target.value)}>{subsets.map((item) => <option key={item}>{item}</option>)}</select>
            <select value={rarity} onChange={(event) => setRarity(event.target.value)}>{['all', 'common', 'uncommon', 'rare', 'epic', 'legendary', 'mythic', 'grail'].map((item) => <option key={item}>{item}</option>)}</select>
          </div>
          <p className="muted">{user.baseOwned}/100 base · {filtered.length} shown</p>
          {filtered.length === 0 && <p>The binder is empty. Rip a case in the studio.</p>}
          <div className="grid-cards">
            {filtered.slice(0, 60).map((card) => <CardFace key={card.uid} card={card} vip={user.vip} />)}
          </div>
        </div>
      )}
      {tab === 'fusion' && (
        <div className="panel stack">
          <h2>Trade-up desk</h2>
          <p>Burn duplicate base cards. Five become a guaranteed numbered parallel. Ten become a bonus Hobby Box. The new rip opens on the studio stage.</p>
          <p className="muted">{user.dupes} duplicates on the desk.</p>
          <div className="row">
            <button className={`btn ${mode === 'parallel' ? 'btn-gold' : ''}`} type="button" onClick={() => setMode('parallel')}>5 → numbered parallel</button>
            <button className={`btn ${mode === 'pack' ? 'btn-gold' : ''}`} type="button" onClick={() => setMode('pack')}>10 → Hobby Box</button>
            <button className="btn btn-gold" type="button" onClick={async () => {
              try {
                const data = await api.fuse(mode)
                play('hit')
                celebrate(data)
                await refresh()
              } catch (error) {
                setMessage(error.message)
              }
            }}>Fuse</button>
          </div>
        </div>
      )}
      {tab === 'names' && (
        <div className="letter-board">
          {nameplates.map((plate) => (
            <article key={plate.code}>
              <b>{plate.name}</b>
              <div className="spell">{plate.spell}</div>
              <p className="muted">{plate.have.length}/{plate.letters.length} letters {plate.claimed ? '· jackpot paid' : ''}</p>
            </article>
          ))}
        </div>
      )}
    </div>
  )
}

function Missions({ user, onClaim }) {
  return (
    <div className="panel">
      <h3>Today</h3>
      {(user.missions || []).map((mission) => (
        <div className="mission" key={mission.id}>
          <span>{mission.text}<br /><small className="muted">{mission.progress}/{mission.goal}</small></span>
          <button className="btn" type="button" disabled={mission.claimed || mission.progress < mission.goal} onClick={() => onClaim(mission.id)}>{mission.claimed ? 'Claimed' : 'Claim'}</button>
        </div>
      ))}
    </div>
  )
}

function Salon({ user, costs, celebrate, refresh, setError }) {
  const [tab, setTab] = useState('guide')
  const [guide, setGuide] = useState(null)
  const [board, setBoard] = useState(null)
  const [history, setHistory] = useState([])
  useEffect(() => {
    Promise.all([api.guide(), api.board(), api.history()]).then(([g, b, h]) => {
      setGuide(g); setBoard(b); setHistory(h.battles)
    }).catch((error) => setError(error.message))
  }, [])
  return (
    <div className="stack">
      <div className="tabs">
        {['guide', 'board', 'history', 'missions'].map((id) => <button key={id} className={`btn ${tab === id ? 'btn-gold' : ''}`} type="button" onClick={() => setTab(id)}>{id}</button>)}
      </div>
      {tab === 'guide' && guide && (
        <div className="panel stack">
          <h2>Scoring guide</h2>
          {guide.sections.map((section) => (
            <div key={section.title}>
              <h3>{section.title}</h3>
              {section.body && <p className="muted">{section.body}</p>}
              {section.rows && (
                <table className="table"><tbody>{section.rows.map(([label, value]) => <tr key={label}><td>{label}</td><td>{value}</td></tr>)}</tbody></table>
              )}
            </div>
          ))}
          <h3>Achievements</h3>
          <div className="row">
            {ACHIEVEMENTS.map(([id, text]) => (
              <span key={id} className={`pill ${user.achievements?.includes(id) ? '' : 'muted'}`}>{user.achievements?.includes(id) ? '✓ ' : ''}{text}</span>
            ))}
          </div>
        </div>
      )}
      {tab === 'board' && board && (
        <div className="stack">
          <HallOfFame user={user} costs={costs} />
          <LeaderTables board={board} />
        </div>
      )}
      {tab === 'history' && (
        <div className="panel">
          <h2>Battle history</h2>
          {history.length === 0 && <p className="muted">No battles yet.</p>}
          {history.map((row) => <div className="mission" key={row.id}><span>{row.result || row.status} vs {row.oppName} · {row.format}</span><b>{row.yourScore}–{row.oppScore}</b></div>)}
        </div>
      )}
      {tab === 'missions' && <Missions user={user} onClaim={async (id) => { try { celebrate(await api.claim(id)); await refresh() } catch (error) { setError(error.message) } }} />}
    </div>
  )
}

function Store({ state, setError, celebrate, refresh }) {
  return (
    <div className="stack">
      <div className="sandbox">Private sandbox. Gem bundles marked Preview do not charge real money. The shelf is shaped so billing can be connected before a public launch.</div>
      <div className="store-grid">
        {state.store.map((item) => (
          <button key={item.id} className="store-card" type="button" onClick={async () => {
            try {
              play('coin')
              celebrate(await api.buy(item.id))
              await refresh()
            } catch (error) {
              setError(error.message)
            }
          }}>
            <b>{item.name}</b>
            <span className="muted">{item.detail}</span>
            <strong>{item.sandbox ? item.price : item.gems ? `${item.gems} gems` : `${item.coins} coins`}</strong>
          </button>
        ))}
      </div>
    </div>
  )
}

function Lab({ setError, celebrate, refresh, push }) {
  const [catalog, setCatalog] = useState(null)
  const [guide, setGuide] = useState(null)
  const [presets, setPresets] = useState([])
  const [presetName, setPresetName] = useState('Night weights')
  useEffect(() => {
    Promise.all([api.labCatalog(), api.guide(), api.labPresets()]).then(([cat, g, saved]) => {
      setCatalog(cat)
      setGuide(g)
      setPresets(saved.presets || [])
    }).catch((error) => setError(error.message))
  }, [])
  if (!catalog || !guide) return <p>Opening the lab…</p>
  function edit(group, key, value) {
    const next = structuredClone(guide.weights)
    next[group][key] = Number(value)
    setGuide({ ...guide, weights: next })
  }
  return (
    <div className="stack">
      <div className="panel">
        <h2>Owner / Dev Lab</h2>
        <p className="muted">Signed-in owners and developers land here automatically. Spawn hits, tune the sheet, grant a bankroll.</p>
        <div className="row">
          <button className="btn" type="button" onClick={() => api.grant({ coins: 2000 }).then(refresh).then(() => push('+2000 coins'))}>+2,000 coins</button>
          <button className="btn" type="button" onClick={() => api.grant({ gems: 50 }).then(refresh).then(() => push('+50 gems'))}>+50 gems</button>
          <button className="btn" type="button" onClick={() => api.grant({ energy: 8 }).then(refresh)}>Refill energy</button>
          <button className="btn" type="button" onClick={() => api.grant({ vip: true }).then(refresh).then(() => push('VIP on'))}>VIP on</button>
          <button className="btn" type="button" onClick={() => api.grant({ vip: false }).then(refresh)}>VIP off</button>
          <button className="btn" type="button" onClick={() => api.seed().then(() => push('Sample board seeded'))}>Seed leaderboard</button>
          <button className="btn" type="button" onClick={() => api.stock().then((data) => { push(`Fusion desk stocked · ${data.code}`); return refresh() })}>Stock fusion desk</button>
          <button className="btn btn-danger" type="button" onClick={() => api.reset().then(refresh).then(() => push('Profile reset'))}>Reset profile</button>
        </div>
      </div>
      <div className="panel">
        <h3>Card and pack spawner</h3>
        <div className="row">
          {catalog.presets.map((preset) => (
            <button key={preset.id} className="btn" type="button" onClick={async () => {
              try {
                const body = preset.pack ? { pack: preset.pack } : { subset: preset.subset, version: preset.version, code: preset.code }
                celebrate(await api.spawn(body))
                await refresh()
                push(preset.label)
              } catch (error) { setError(error.message) }
            }}>{preset.label}</button>
          ))}
        </div>
      </div>
      <div className="panel stack">
        <h3>Live scoring</h3>
        {['type', 'serial', 'player', 'bonus', 'streak'].map((group) => (
          <div key={group}>
            <h3>{group}</h3>
            <div className="weights">
              {Object.entries(guide.weights[group]).map(([key, value]) => (
                <label key={key}>{key}<input type="number" step="any" value={value} onChange={(event) => edit(group, key, event.target.value)} /></label>
              ))}
            </div>
          </div>
        ))}
        <label>Rookie Surge<input type="number" step="0.1" value={guide.weights.rookieSurge} onChange={(event) => setGuide({ ...guide, weights: { ...guide.weights, rookieSurge: Number(event.target.value) } })} /></label>
        <div className="row">
          <button className="btn btn-gold" type="button" onClick={async () => { const saved = await api.saveScoring(guide.weights); setGuide(saved); push('Weights saved') }}>Save weights</button>
          <input value={presetName} onChange={(event) => setPresetName(event.target.value)} />
          <button className="btn" type="button" onClick={() => api.savePreset(presetName, guide.weights).then(async () => { setPresets((await api.labPresets()).presets); push('Preset saved') })}>Save preset</button>
          {presets.filter((preset) => preset.id !== 'default').map((preset) => (
            <button key={preset.id} className="btn" type="button" onClick={() => api.applyPreset(preset.id).then((data) => { setGuide(data); push(`${preset.name} applied`) })}>{preset.name}</button>
          ))}
          <button className="btn" type="button" onClick={() => api.applyPreset('default').then((data) => { setGuide(data); push('Default restored') })}>Restore default</button>
          <button className="btn" type="button" onClick={() => api.rescore().then(() => push('Vault rescored'))}>Rescore vault</button>
        </div>
      </div>
      <Odds />
    </div>
  )
}

function Odds() {
  const [report, setReport] = useState(null)
  const [format, setFormat] = useState('hobby')
  useEffect(() => { api.odds().then(setReport).catch(() => {}) }, [])
  if (!report) return null
  const groups = report.groups.filter((group) => group.format === format)
  return (
    <div className="panel stack">
      <h3>Odds inspector</h3>
      <p className="muted">{report.structure[format] || report.structure.hobby}</p>
      <div className="row">
        <button className={`btn ${format === 'hobby' ? 'btn-gold' : ''}`} type="button" onClick={() => setFormat('hobby')}>Hobby</button>
        <button className={`btn ${format === 'hattrick' ? 'btn-gold' : ''}`} type="button" onClick={() => setFormat('hattrick')}>Hat-Trick</button>
      </div>
      {groups.map((group) => (
        <div key={group.slot}>
          <h3>{group.slot} · about {group.expectedHits} per {format === 'hobby' ? 'box' : 'pack'}</h3>
          <table className="table">
            <tbody>
              {group.rows.slice(0, 12).map((row) => (
                <tr key={`${row.name}${row.version}`}><td>{row.name} {row.version}</td><td>1:{row.published}</td><td>{(row.slotShare * 100).toFixed(1)}% of slot</td></tr>
              ))}
            </tbody>
          </table>
        </div>
      ))}
    </div>
  )
}

const ACHIEVEMENTS = [
  ['first-rip', 'First case'],
  ['first-win', 'First win'],
  ['emerald', 'Pulled a 1/1'],
  ['grail', 'The Grail'],
  ['book', 'Book card'],
  ['goldbox', 'Museum Gold'],
  ['streak5', 'Hot streak 5'],
  ['streak10', 'Hot streak 10'],
  ['base25', '25 base cards'],
  ['base50', '50 base cards'],
  ['base100', 'Base set complete'],
  ['named', 'Spelled a nameplate'],
  ['packs25', '25 packs'],
]

function Scores({ state, setError }) {
  const [board, setBoard] = useState(null)
  useEffect(() => { api.board().then(setBoard).catch((error) => setError(error.message)) }, [])
  return (
    <div className="stack">
      <HallOfFame user={state.user} costs={state.costs} />
      <LeaderTables board={board} />
    </div>
  )
}

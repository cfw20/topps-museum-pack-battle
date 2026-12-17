async function request(path, { method = 'GET', body } = {}) {
  const response = await fetch(path, {
    method,
    headers: body ? { 'Content-Type': 'application/json' } : undefined,
    body: body ? JSON.stringify(body) : undefined,
  })
  const data = await response.json().catch(() => ({}))
  if (!response.ok) throw new Error(data.error || 'The gallery hit a snag')
  return data
}

export const api = {
  state: () => request('/api/state'),
  rename: (name) => request('/api/profile', { method: 'POST', body: { name } }),
  daily: () => request('/api/daily', { method: 'POST', body: {} }),
  claim: (id) => request(`/api/missions/${id}/claim`, { method: 'POST', body: {} }),
  rip: (format) => request('/api/rip', { method: 'POST', body: { format } }),
  buy: (id) => request(`/api/store/${id}`, { method: 'POST', body: {} }),
  fuse: (mode) => request('/api/fuse', { method: 'POST', body: { mode } }),
  vault: () => request('/api/vault'),
  nameplates: () => request('/api/nameplates'),
  guide: () => request('/api/guide'),
  odds: () => request('/api/odds'),
  board: () => request('/api/leaderboard'),
  history: () => request('/api/history'),
  ai: (body) => request('/api/battle/ai', { method: 'POST', body }),
  battle: (id) => request(`/api/battle/${id}`),
  next: (id) => request(`/api/battle/${id}/next`, { method: 'POST', body: {} }),
  close: (id) => request(`/api/battle/${id}/close`, { method: 'POST', body: {} }),
  emote: (id, emoji) => request(`/api/battle/${id}/emote`, { method: 'POST', body: { emoji } }),
  rooms: () => request('/api/rooms'),
  createRoom: (body) => request('/api/rooms', { method: 'POST', body }),
  join: (code) => request('/api/rooms/join', { method: 'POST', body: { code } }),
  room: (id) => request(`/api/rooms/${id}`),
  ready: (id) => request(`/api/rooms/${id}/ready`, { method: 'POST', body: {} }),
  advance: (id) => request(`/api/rooms/${id}/advance`, { method: 'POST', body: {} }),
  roomEmote: (id, emoji) => request(`/api/rooms/${id}/emote`, { method: 'POST', body: { emoji } }),
  leave: (id) => request(`/api/rooms/${id}/leave`, { method: 'POST', body: {} }),
  labCatalog: () => request('/api/lab/catalog'),
  labPresets: () => request('/api/lab/presets'),
  saveScoring: (weights) => request('/api/lab/scoring', { method: 'PUT', body: { weights } }),
  savePreset: (name, weights) => request('/api/lab/presets', { method: 'POST', body: { name, weights } }),
  applyPreset: (id) => request(`/api/lab/presets/${id}/apply`, { method: 'POST', body: {} }),
  rescore: () => request('/api/lab/rescore', { method: 'POST', body: {} }),
  grant: (body) => request('/api/lab/grant', { method: 'POST', body }),
  spawn: (body) => request('/api/lab/spawn', { method: 'POST', body }),
  reset: () => request('/api/lab/reset', { method: 'POST', body: {} }),
  seed: () => request('/api/lab/seed', { method: 'POST', body: {} }),
}

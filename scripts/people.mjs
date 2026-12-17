import checklist from '../data/checklist.json' with { type: 'json' }
import { normName } from '../server/players.mjs'

export function slugOf(name) {
  return normName(name).replace(/\s+/g, '-')
}

export function checklistPeople() {
  const people = new Map()
  for (const cards of Object.values(checklist.subsets)) {
    for (const card of cards) {
      for (const subject of card.subjects || []) {
        const key = normName(subject.name)
        if (!people.has(key)) people.set(key, { key, name: subject.name, club: subject.club || 'Europe' })
      }
    }
  }
  return [...people.values()]
}

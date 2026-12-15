import RELIC_DATA from '../data/relics.json'
import FIXTURE_DATA from '../data/fixtures.json'
import TROPHY_DATA from '../data/trophies.json'

export const RELIC_RULES = RELIC_DATA.rules
export const RELICS = RELIC_DATA.relics
export const FIXTURE_INTRO = FIXTURE_DATA.intro
export const FIXTURES = FIXTURE_DATA.fixtures
export const TROPHIES = TROPHY_DATA.trophies

// The book colours relics with the four class colours (red Stalwart, yellow Vagabond,
// green Mendicant, blue Wright), and their effects follow those classes' themes. The
// colour is thematic only: any job can take any relic (p245).
export const RELIC_COLOURS = [
  { key: 'red', label: 'Stalwart', colour: 'red', color: '#d64533' },
  { key: 'yellow', label: 'Vagabond', colour: 'yellow', color: '#e0a100' },
  { key: 'green', label: 'Mendicant', colour: 'green', color: '#3fae49' },
  { key: 'blue', label: 'Wright', colour: 'blue', color: '#3f7fd6' },
]
export const colourOf = (key) => RELIC_COLOURS.find((c) => c.key === key)?.color
export const relicByName = (name) => RELICS.find((r) => r.name.toLowerCase() === (name || '').trim().toLowerCase())
export const fixtureByName = (name) => FIXTURES.find((f) => f.name.toLowerCase() === (name || '').trim().toLowerCase())

// Ranks: 1-3 are levels I-III, 4 is Aspected. 6 dust per level, 12 to aspect (p242, p245).
export const RANKS = [
  { value: 1, label: 'I' },
  { value: 2, label: 'II' },
  { value: 3, label: 'III' },
  { value: 4, label: 'Aspected' },
]
export const DUST_FOR_NEXT = { 1: 6, 2: 6, 3: 12 }

// The relic text a character has unlocked at a rank.
export function unlocked(relic, rank) {
  if (!relic) return []
  const out = relic.tiers.slice(0, Math.min(rank || 1, 3)).map((t, i) => ({ label: ['I', 'II', 'III'][i], text: t }))
  if (rank >= 4 && relic.aspected) out.push({ label: 'Aspected', text: relic.aspected })
  return out
}

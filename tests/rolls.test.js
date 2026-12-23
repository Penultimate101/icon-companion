import assert from 'node:assert/strict'
import { test } from 'node:test'
import { howToRoll, poolFor, promptText, readDice } from '../src/lib/gm/rolls.js'
import { recapText } from '../src/lib/gm/recap.js'

test('dice pools follow the book: at most 2 extra either way, never below 0', () => {
  assert.equal(poolFor(2, 1), 3)
  assert.equal(poolFor(4, 5), 6)
  assert.equal(poolFor(1, -2), 0)
  assert.equal(howToRoll(3, '!r'), '`!r 3d6`, keep the highest')
  assert.equal(howToRoll(0, ''), '**2d6**, keep the lowest')
})

test('reads results, and 0 dice can never be critical', () => {
  assert.equal(readDice([2, 3], 2), 'fail')
  assert.equal(readDice([2, 5], 2), 'partial')
  assert.equal(readDice([6, 1], 2), 'success')
  assert.equal(readDice([6, 6, 1], 3), 'critical')
  assert.equal(readDice([6, 6], 0), 'success')
  assert.equal(readDice([6, 3], 0), 'fail')
})

test('prompts give each player their dice, or the general rule without a sheet', () => {
  const base = { kind: 'action', action: 'Sneak', risk: 'desperate', effect: 'weak', stakes: 'Past the guards.', command: '!r' }
  assert.equal(
    promptText({ ...base, people: [{ name: 'Mara', rating: 2 }] }),
    '🎲 **Mara**: roll **Sneak**.\nPast the guards.\nRisk: **desperate**. Effect: **weak**.\nDice: `!r 2d6`, keep the highest',
  )
  const mixed = promptText({ ...base, people: [{ name: 'Mara', rating: 0 }, { name: 'Finn', rating: null }], extra: 1 })
  assert.match(mixed, /Mara: `!r 1d6`, keep the highest\nFinn: one d6 per dot in Sneak, plus 1, keep the highest/)
  const fortune = promptText({ ...base, kind: 'fortune', people: [] })
  assert.match(fortune, /^🎲 roll \*\*Sneak\*\* \(fortune roll\)\./)
  assert.doesNotMatch(fortune, /Risk/)
})

test('the recap is in order and leaves out posts that never reached the players', () => {
  const at = Date.UTC(2026, 0, 1, 12)
  const post = (text, status) => ({ kind: 'post', at, who: 'Narrator', title: '', text, discord: { status } })
  const text = recapText(
    {
      id: 's',
      name: 'Session 3',
      started: at,
      log: [
        post('Rain.', 'sent'),
        post('A typo.', 'removed'),
        post('Lost.', 'failed'),
        { kind: 'roll', at, roll: 'action', action: 'Sneak', risk: 'risky', effect: 'normal', stakes: '', people: [{ name: 'Mara', result: 'partial' }] },
        { kind: 'clock', at, name: 'The hunt', from: 4, to: 6, len: 6 },
        { kind: 'said', at, who: 'Finn', text: 'I owe you one.' },
      ],
    },
    { clocks: [{ name: 'The hunt', value: 6, len: 6 }], later: [{ session: 's', who: 'Finn', text: 'I owe you one.' }, { session: 'other', text: 'Old.' }] },
  )
  assert.match(text, /Rain\.[\s\S]*Mara: Success with a cost[\s\S]*4 to 6 of 6 \(full\)[\s\S]*Finn said: "I owe you one\."[\s\S]*later pay-off[\s\S]*Clocks now/)
  assert.doesNotMatch(text, /typo|Lost|Old/)
})

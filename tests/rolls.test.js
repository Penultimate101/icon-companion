import assert from 'node:assert/strict'
import { test } from 'node:test'
import { extraLabel, poolFor, promptText, readDice } from '../src/lib/gm/rolls.js'
import { recapText } from '../src/lib/gm/recap.js'

test('dice pools follow the book: at most 2 extra either way, never below 0', () => {
  assert.equal(poolFor(2, 1), 3)
  assert.equal(poolFor(4, 5), 6)
  assert.equal(poolFor(1, -2), 0)
  assert.deepEqual([2, 1, -1, -2].map(extraLabel), ['+2 boons', '+1 boon', '1 curse', '2 curses'])
})

test('reads results, and 0 dice can never be critical', () => {
  assert.equal(readDice([2, 3], 2), 'fail')
  assert.equal(readDice([2, 5], 2), 'partial')
  assert.equal(readDice([6, 1], 2), 'success')
  assert.equal(readDice([6, 6, 1], 3), 'critical')
  assert.equal(readDice([6, 6], 0), 'success')
  assert.equal(readDice([6, 3], 0), 'fail')
})

test('prompts say what to roll and the bonuses, never the dice', () => {
  const base = { kind: 'action', action: 'Sneak', risk: 'desperate', effect: 'weak', stakes: 'Past the guards.', people: [{ name: 'Mara', rating: 2 }, { name: 'Finn', rating: null }] }
  assert.equal(promptText(base), '🎲 **Mara**, **Finn**: roll **Sneak**.\nPast the guards.\nRisk: **desperate**. Effect: **weak**.')
  assert.match(promptText({ ...base, extra: 1, why: 'the alarm is off' }), /\n\*\*\+1 boon\*\*: the alarm is off$/)
  assert.match(promptText({ ...base, extra: -2 }), /\n\*\*2 curses\*\*$/)
  assert.equal(promptText({ ...base, kind: 'fortune', people: [], stakes: '' }), '🎲 roll **Sneak** (fortune roll).')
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

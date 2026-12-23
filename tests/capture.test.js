import test from 'node:test'
import assert from 'node:assert/strict'
import { addLine, dropLines, editLine, fillRolled, findPool, matchTyped } from '../src/lib/gm/capture.js'

const CH = '111'
let n = 0
const makeId = () => `e${++n}`
const roll = (names, over = {}) => ({ id: makeId(), at: 1000, kind: 'roll', roll: 'action', action: 'Sneak', place: CH, people: names.map((name) => ({ name, result: null })), discord: { status: 'sent', ids: ['p1'] }, ...over })
const dice = (text, over = {}) => ({ id: `m${++n}`, channel: CH, at: 5000, who: 'Avrae', bot: true, text, mentions: [], files: [], ...over })

test('reads d6 pools from dice bots', () => {
  assert.deepEqual(findPool('@Sam  :game_die:\n**Result**: 3d6 (**6**, 4, 2)\n**Total**: 12'), { dice: [6, 4, 2], pool: 3 })
  assert.deepEqual(findPool('**Result**: 3d6kh1 (**6**, ~~4~~, ~~2~~)\n**Total**: 6'), { dice: [6, 4, 2], pool: 3 })
  assert.deepEqual(findPool('2d6kl1 (~~5~~, **1**)'), { dice: [5, 1], pool: 0 })
  assert.deepEqual(findPool('1d6: [4]'), { dice: [4], pool: 1 })
  for (const other of ['1d20 (17) + 3', '3d6 (6, 4)', 'I rolled 2d6 yesterday', '2d6 (7, 1)', '']) assert.equal(findPool(other), null)
})

test('a typed roll fills in the right player', () => {
  const byMention = roll(['Mara', 'Finn'])
  matchTyped([byMention], dice('2d6 (5, 1)', { mentions: [{ id: 'u2', name: 'Kim' }] }), { u2: 'Finn' })
  assert.deepEqual(byMention.people.map((p) => p.result), [null, 'partial'])

  const alone = roll(['Mara'])
  matchTyped([alone], dice('2d6 (6, 6)'), {})
  assert.deepEqual(alone.people[0], { name: 'Mara', result: 'critical', dice: [6, 6] })
  matchTyped([alone], dice('1d6 (1)'), {})
  assert.equal(alone.people[0].result, 'critical', 'a second roll changes nothing')

  // Tupper posts the command under the character's name, and the dice bot answers it.
  const byCommand = roll(['Mara', 'Finn'])
  const log = [byCommand]
  addLine(log, { id: 'c', channel: CH, at: 4000, who: 'finn', text: '!r 1d6', user: null }, { makeId })
  matchTyped(log, dice('1d6 (2)'), {})
  assert.deepEqual(byCommand.people.map((p) => p.result), [null, 'fail'])
})

test('an unclear roll waits for the GM, and unrelated rolls are left alone', () => {
  const prompt = roll(['Mara', 'Finn'])
  matchTyped([prompt], dice('@Sam 1d6 (6)', { mentions: [{ id: 'u9', name: 'Sam' }] }), {})
  assert.deepEqual(prompt.people.map((p) => p.result), [null, null])
  assert.deepEqual(prompt.loose, [{ who: 'Sam', user: 'u9', dice: [6], result: 'success' }])
  const quiet = [roll(['Mara'], { place: '222' }), roll(['Mara'], { at: -9e9 }), roll(['Mara'], { discord: { status: 'removed', ids: [] } })]
  matchTyped(quiet, dice('1d6 (6)'), {})
  matchTyped([quiet[0]], dice('1d6 (6)', { bot: false, channel: '222' }), {})
  assert.ok(quiet.every((e) => !e.people[0].result && !e.loose))
})

test('the Roll button fills in the player, or adds them when everyone was asked', () => {
  const log = [roll(['Mara', 'Finn']), roll(['Everyone'], { discord: { status: 'sent', ids: ['p2'] } })]
  fillRolled(log, { prompt: 'p1', name: 'Finn', dice: [6, 2], outcome: 'success' })
  assert.deepEqual(log[0].people[1], { name: 'Finn', result: 'success', dice: [6, 2] })
  fillRolled(log, { prompt: 'p2', name: 'Sam', dice: [1], outcome: 'fail' })
  fillRolled(log, { prompt: 'p2', name: 'Kim', dice: [4], outcome: 'partial' })
  assert.deepEqual(log[1].people.map((p) => p.name), ['Sam', 'Kim'])
  fillRolled(log, { prompt: 'unknown', name: 'Sam', dice: [1], outcome: 'fail' })
})

test('chat lines land in order, once, and follow edits and deletions', () => {
  const log = []
  const line = (id, at, text) => ({ id, channel: CH, at, who: 'Sam', text, user: 'u1', files: [] })
  addLine(log, line('b', 2, 'second'), { makeId })
  addLine(log, line('a', 1, 'first'), { makeId })
  assert.equal(addLine(log, line('b', 2, 'second'), { makeId }), null)
  addLine(log, { ...line('c', 3, ''), files: ['map.png'] }, { makeId })
  assert.deepEqual(log.map((e) => e.text), ['first', 'second', '[map.png]'])
  editLine(log, line('a', 1, 'fixed'))
  dropLines(log, ['b'])
  assert.deepEqual(log.map((e) => e.text), ['fixed', '[map.png]'])
})

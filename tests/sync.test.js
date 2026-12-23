import test from 'node:test'
import assert from 'node:assert/strict'
import { plan } from '../src/lib/gm/syncPlan.js'

test('decides which side wins, and asks when both changed', () => {
  assert.equal(plan({}), 'save')
  assert.equal(plan({ version: 'a', last: 'a', changed: false }), 'nothing')
  assert.equal(plan({ version: 'a', last: 'a', changed: true }), 'save')
  assert.equal(plan({ version: 'b', last: 'a', changed: false }), 'load')
  assert.equal(plan({ version: 'b', last: undefined, changed: true, blank: true }), 'load')
  assert.equal(plan({ version: 'b', last: 'a', changed: true }), 'ask')
  assert.equal(plan({ version: 'b', last: 'a', changed: true, keep: 'folder' }), 'load')
  assert.equal(plan({ version: 'b', last: 'a', changed: true, keep: 'here' }), 'replace')
})

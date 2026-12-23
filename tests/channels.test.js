import test from 'node:test'
import assert from 'node:assert/strict'
import { channelFor, findSame, readChannels } from '../src/lib/gm/channels.js'
import { parseLink } from '../src/lib/gm/discord.js'

const url = (n) => `https://discord.com/api/webhooks/12345678901234567${n}/${'fake-token_'.repeat(6)}`

test('links saved by the first version become named channels', () => {
  const both = readChannels({ story: url(1), rolls: url(2) })
  assert.deepEqual(both.channels.map((c) => c.name), ['Story', 'Rolls'])
  assert.equal(channelFor(both, 'post').url, url(1))
  assert.equal(channelFor(both, 'rolls').url, url(2))
  const one = readChannels({ story: url(1), rolls: '' })
  assert.equal(channelFor(one, 'rolls').url, url(1))
  assert.deepEqual(readChannels(null).channels, [])
  assert.equal(readChannels({ channels: [], bridge: { code: 'x' } }).bridge.capture, true)
})

test('rolls follow posts until a channel is picked, and a removed pick falls back', () => {
  const saved = readChannels({ channels: [1, 2, 3].map((n) => ({ id: `c${n}`, name: `C${n}`, url: url(n) })), post: 'c2', rolls: '' })
  assert.equal(channelFor(saved, 'rolls').id, 'c2')
  saved.rolls = 'c3'
  assert.equal(channelFor(saved, 'rolls').id, 'c3')
  saved.channels.splice(1, 1)
  assert.equal(channelFor(saved, 'post').id, 'c1')
  saved.channels.length = 0
  assert.equal(channelFor(saved, 'post'), null)
})

test('threads under one webhook are separate channels', () => {
  const channels = [{ id: 'a', name: 'A', url: url(1) }]
  assert.equal(findSame(channels, parseLink(url(1))).id, 'a')
  assert.equal(findSame(channels, parseLink(`${url(1)}?thread_id=123456789012345678`)), undefined)
})

// The Discord channels a GM has connected, and which one posts and roll prompts go to.
import { parseLink } from './discord.js'

// Read what the browser saved. The first version kept one link for the story and one for rolls.
export function readChannels(raw) {
  if (Array.isArray(raw?.channels)) {
    return { channels: raw.channels.filter((c) => c && parseLink(c.url)), post: raw.post ?? '', rolls: raw.rolls ?? '' }
  }
  const channels = []
  if (parseLink(raw?.story)) channels.push({ id: 'story', name: 'Story', url: raw.story })
  if (parseLink(raw?.rolls)) channels.push({ id: 'rolls', name: 'Rolls', url: raw.rolls })
  const has = (id) => (channels.some((c) => c.id === id) ? id : '')
  return { channels, post: has('story'), rolls: has('rolls') }
}

// `use` is 'post' or 'rolls'. Rolls go where posts go until the GM picks a channel for them.
export function channelFor(saved, use) {
  const picked = (id) => saved.channels.find((c) => c.id === id)
  return (use === 'rolls' && picked(saved.rolls)) || picked(saved.post) || saved.channels[0] || null
}

// The same webhook can serve several threads, so the thread counts as part of the address.
export function findSame(channels, link) {
  return channels.find((c) => {
    const other = parseLink(c.url)
    return other.id === link.id && other.threadId === link.threadId
  })
}

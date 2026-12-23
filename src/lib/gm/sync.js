// Keeps the GM page the same on every computer, through a folder that City Bridge can write to and
// that Dropbox, Google Drive or similar copies between them.
import { reactive, watch } from 'vue'
import { state, party } from '../store.js'
import { bridge, connect, disconnect, request } from './bridge.js'
import { applyFile, exportFile, gm, hear, links, readFile, sharedLinks, watchChannels } from './store.js'
import { plan } from './syncPlan.js'

const SAVE_EVERY_MS = 20000

// at: when the folder and this page last matched. clash: when each side changed, if both did.
export const sync = reactive({ at: 0, why: '', clash: null })

// Everything that is shared, without the time of the last change, to tell whether anything changed.
async function digest() {
  const text = JSON.stringify({ gm: { ...gm, updated: 0 }, characters: state.characters, party, links: sharedLinks() })
  const bytes = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text))
  return Array.from(new Uint8Array(bytes), (b) => b.toString(16).padStart(2, '0')).join('')
}

async function step(keep) {
  const last = links.bridge.sync || {}
  const file = await request({ type: 'sync-read' })
  // Read both at the same moment, so what is typed meanwhile counts as a new change.
  const data = exportFile()
  const here = await digest()
  const blank = !gm.updated && !state.characters.length
  const todo = plan({ version: file.version, last: last.version, changed: here !== last.digest, blank, keep })
  if (todo === 'ask') {
    sync.clash = { folder: readFile(file.data).gm.updated || 0, here: gm.updated }
    return
  }
  if (todo === 'load') {
    applyFile(readFile(file.data), { undo: keep === 'folder' })
    links.bridge.sync = { version: file.version, digest: await digest() }
    watchChannels()
  }
  if (todo === 'save' || todo === 'replace') {
    const saved = await request({ type: 'sync-write', data, base: file.version, force: todo === 'replace' })
    if (saved.conflict) return // it changed this very moment, so look again next time
    links.bridge.sync = { version: saved.version, digest: here }
  }
  sync.clash = null
  sync.at = Date.now()
}

let running = null
// keep: 'folder' or 'here', when the GM has chosen between two versions.
export async function syncNow(keep) {
  if (!bridge.sync || bridge.status !== 'on') return
  await running
  running = step(keep)
    .then(() => (sync.why = ''))
    .catch((error) => (sync.why = error.message))
  await running
  running = null
}

let timer = null
watch([gm, () => state.characters, party, links], () => {
  if (!bridge.sync || timer) return
  timer = setTimeout(() => {
    timer = null
    if (!sync.clash) syncNow()
  }, SAVE_EVERY_MS)
}, { deep: true })
// Leaving the page saves, and coming back picks up what another computer did.
document.addEventListener('visibilitychange', () => !sync.clash && syncNow())

export function connectBridge(code) {
  links.bridge.code = code
  Object.assign(sync, { at: 0, why: '', clash: null })
  if (!code) return disconnect()
  connect({
    code,
    onReady: async () => {
      await syncNow()
      watchChannels()
    },
    onEvent: hear,
  })
}

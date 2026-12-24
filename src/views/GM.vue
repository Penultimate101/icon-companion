<script setup>
import { computed, onMounted, onUnmounted, ref } from 'vue'
import { gm, links, session, startSession, channelOf, saveProblem, exportFile, readFile, applyFile, canUndoImport, undoImport } from '../lib/gm/store.js'
import { recapText } from '../lib/gm/recap.js'
import { disconnect } from '../lib/gm/bridge.js'
import { connectBridge, sync, syncNow } from '../lib/gm/sync.js'
import PostBox from '../components/gm/PostBox.vue'
import RollBox from '../components/gm/RollBox.vue'
import FightBox from '../components/gm/FightBox.vue'
import SessionLog from '../components/gm/SessionLog.vue'
import ScenesBox from '../components/gm/ScenesBox.vue'
import StoredBox from '../components/gm/StoredBox.vue'
import CastBox from '../components/gm/CastBox.vue'
import ClocksBox from '../components/gm/ClocksBox.vue'
import LaterBox from '../components/gm/LaterBox.vue'
import RulesBox from '../components/gm/RulesBox.vue'
import SetupBox from '../components/gm/SetupBox.vue'

const tab = ref('post')
const setup = ref(false)
const connected = computed(() => !!channelOf('post'))
onMounted(() => links.bridge.code && connectBridge(links.bridge.code))
onUnmounted(disconnect)
const incoming = ref(null) // a file waiting for a yes
const fileError = ref('')
const undo = ref(canUndoImport())
const copied = ref(false)

const when = (at) => (at ? new Date(at).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' }) : 'never')

function download(text, name, type) {
  const a = document.createElement('a')
  a.href = URL.createObjectURL(new Blob([text], { type }))
  a.download = name
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 1000)
}
const stamp = () => new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 16).replace('T', ' ').replace(':', '')
const save = () => download(exportFile(), `GM page ${stamp()}.json`, 'application/json')

async function pick(event) {
  const file = event.target.files[0]
  event.target.value = ''
  fileError.value = ''
  incoming.value = null
  if (!file) return
  try {
    incoming.value = readFile(await file.text())
  } catch (error) {
    fileError.value = error.message
  }
}
const older = computed(() => incoming.value && gm.updated > (incoming.value.gm.updated || 0))
function accept() {
  applyFile(incoming.value)
  incoming.value = null
  undo.value = true
}
async function settle(keep) {
  await syncNow(keep)
  undo.value = canUndoImport()
}
function goBack() {
  undoImport()
  undo.value = false
}
async function copyRecap() {
  await navigator.clipboard.writeText(recapText(session(), { clocks: gm.clocks, later: gm.later }))
  copied.value = true
  setTimeout(() => (copied.value = false), 1500)
}
</script>

<template>
  <div class="gm">
    <header class="row gap wrap gm-bar">
      <h1>GM screen</h1>
      <select v-model="gm.current" aria-label="Session"><option v-for="s in gm.sessions" :key="s.id" :value="s.id">{{ s.name || 'Untitled' }}</option></select>
      <input v-model="session().name" aria-label="Session name" placeholder="Session name" />
      <button class="small" @click="startSession">New session</button>
      <span class="grow"></span>
      <button class="small" title="Everything in this session's log as text" @click="copyRecap">{{ copied ? 'Copied' : 'Copy for recap' }}</button>
      <button class="small" title="Everything on this page, with your webhook links. Keep the file private." @click="save">Export</button>
      <label class="button small">Import<input type="file" accept=".json,application/json" hidden @change="pick" /></label>
      <button class="small" :class="{ primary: !connected }" @click="setup = !setup">{{ connected ? 'Discord channels' : 'Connect Discord' }}</button>
    </header>

    <p v-if="saveProblem" class="note error">This browser isn’t saving any more, probably because its storage is full. Export now, then remove old pasted chat from the log.</p>
    <div v-if="sync.clash" class="card selected">
      <p>This computer and your sync folder both have changes. The folder’s were last made {{ when(sync.clash.folder) }}, and this computer’s {{ when(sync.clash.here) }}. Which should stay?</p>
      <div class="row gap"><button @click="settle('folder')">Use the folder’s</button><button @click="settle('here')">Keep this computer’s</button></div>
    </div>
    <p v-if="fileError" class="error">{{ fileError }}</p>
    <div v-if="incoming" class="card selected">
      <p>
        Replace this GM page with the file? The file was last changed {{ when(incoming.gm.updated) }}. This browser was last changed {{ when(gm.updated) }}.
        <b v-if="older" class="error">The file is older than what you have here.</b>
      </p>
      <p class="small muted">Characters, the party and your Discord channels come along too. Characters that are only in this browser stay.</p>
      <div class="row gap"><button class="primary" @click="accept">Replace</button><button @click="incoming = null">Cancel</button></div>
    </div>
    <p v-if="undo && !incoming" class="small muted">You replaced what was on this page. <button class="link" @click="goBack">Go back to what was here before</button></p>
    <SetupBox v-if="setup" @close="setup = false" />

    <div class="gm-cols">
      <div class="stack">
        <ScenesBox @use="tab = 'post'" />
        <StoredBox @use="tab = 'post'" />
        <CastBox @use="tab = 'post'" />
      </div>
      <div class="stack gm-middle">
        <section class="card">
          <div class="tabs">
            <button :class="{ active: tab === 'post' }" @click="tab = 'post'">Post</button>
            <button :class="{ active: tab === 'roll' }" @click="tab = 'roll'">Ask for a roll</button>
            <button :class="{ active: tab === 'fight' }" @click="tab = 'fight'">Fight</button>
          </div>
          <PostBox v-show="tab === 'post'" />
          <RollBox v-show="tab === 'roll'" />
          <FightBox v-show="tab === 'fight'" />
        </section>
        <SessionLog />
      </div>
      <div class="stack">
        <RulesBox />
        <ClocksBox />
        <LaterBox />
      </div>
    </div>
  </div>
</template>

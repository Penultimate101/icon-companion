<script setup>
import { computed, ref } from 'vue'
import { state, party, partyMembers, campNow, startExpedition, startInterlude, endSession, bondOf, jobOf, classOf, maxEffort, maxStrain, maxHp } from '../lib/store.js'
import { XP_TRIGGERS } from '../data/rules.js'
import { FIXTURES, fixtureByName } from '../lib/relics.js'

const members = computed(() => partyMembers())
const others = computed(() => state.characters.filter((c) => !party.members.includes(c.id)))
const confirm = ref(null) // which group action is waiting for a second click
const sessionXp = ref({})
const newAmbition = ref({ name: '', len: 6 })
const newFixture = ref({ name: '', notes: '' })

function toggleMember(id) {
  const i = party.members.indexOf(id)
  if (i >= 0) party.members.splice(i, 1)
  else party.members.push(id)
}
function run(kind) {
  if (confirm.value !== kind) {
    confirm.value = kind
    return
  }
  confirm.value = null
  if (kind === 'camp') campNow()
  if (kind === 'start') startExpedition()
  if (kind === 'win') startInterlude(true)
  if (kind === 'lose') startInterlude(false)
  if (kind === 'session') {
    endSession(sessionXp.value)
    sessionXp.value = {}
  }
}
function addAmbition() {
  if (!newAmbition.value.name.trim()) return
  party.ambitions.push({ name: newAmbition.value.name.trim(), len: newAmbition.value.len, value: 0 })
  newAmbition.value = { name: '', len: 6 }
}
function addFixture() {
  if (!newFixture.value.name.trim()) return
  party.fixtures.push({ name: newFixture.value.name.trim(), notes: newFixture.value.notes.trim() })
  newFixture.value = { name: '', notes: '' }
}
const campsLeft = computed(() => Math.max(0, (party.expedition.camps || 0) - party.expedition.campsUsed))
const time = (t) => new Date(t).toLocaleString([], { weekday: 'short', hour: '2-digit', minute: '2-digit' })
</script>

<template>
  <div class="sheet-head">
    <div>
      <h1>Party and camp</h1>
      <input v-model="party.name" placeholder="Group name" class="party-name" />
    </div>
  </div>
  <p class="small muted">
    The party sheet is shared by the whole group (book p253). It lives in this browser only, so it works best on the GM's
    device with copies of everyone's characters imported.
  </p>

  <div class="two-col">
    <section>
      <!-- MEMBERS -->
      <div class="card section-card">
        <h2>Members</h2>
        <p v-if="!members.length" class="muted small">Add characters from this browser below.</p>
        <table v-else class="tbl small party-table">
          <tr><th>Name</th><th>Bond / job</th><th>Effort used</th><th>Strain</th><th>HP</th><th>Wounds</th><th>xp</th><th>Dust</th><th></th></tr>
          <tr v-for="c in members" :key="c.id">
            <td><router-link :to="`/sheet/${c.id}`">{{ c.name || 'Unnamed' }}</router-link></td>
            <td>{{ bondOf(c)?.name.replace('The ', '') || '?' }} / <span :style="{ '--cc': classOf(c)?.color }" data-cc>{{ jobOf(c)?.name || '?' }}</span> {{ c.level }}</td>
            <td>{{ c.track.effort }} / {{ maxEffort(c) }}</td>
            <td>{{ c.track.strain }} / {{ maxStrain(c) }}</td>
            <td>{{ c.track.hp ?? '?' }} / {{ maxHp(c) ?? '?' }}</td>
            <td>{{ c.track.wounds }}</td>
            <td><input v-model.number="c.xp" type="number" min="0" class="num tiny-num" /></td>
            <td><input v-model.number="c.dust" type="number" min="0" class="num tiny-num" /></td>
            <td><button class="tiny ghost" @click="toggleMember(c.id)">Remove</button></td>
          </tr>
        </table>
        <div v-if="others.length" class="row gap wrap small">
          Add:
          <button v-for="c in others" :key="c.id" class="tiny" @click="toggleMember(c.id)">{{ c.name || 'Unnamed' }}</button>
        </div>
      </div>

      <!-- EXPEDITION -->
      <div class="card section-card">
        <h2>Expedition</h2>
        <label class="small">Goal, as a question
          <input v-model="party.expedition.goal" class="full" placeholder="Will the heroes ...?" />
        </label>
        <div class="row gap wrap small" style="margin-top: 0.5rem">
          <label class="inline">Camps allowed <input v-model.number="party.expedition.camps" type="number" min="0" class="num tiny-num" /></label>
          <span class="boxes"><span v-for="n in party.expedition.camps || 0" :key="n" class="box" :class="{ on: n <= party.expedition.campsUsed }"></span></span>
          <span class="muted">{{ campsLeft }} left</span>
        </div>
        <div class="row gap wrap small" style="margin-top: 0.4rem">
          <label class="inline">Reward xp <input v-model.number="party.expedition.xp" type="number" min="0" class="num tiny-num" /></label>
          <label class="inline">Reward dust <input v-model.number="party.expedition.dust" type="number" min="0" class="num tiny-num" /></label>
          <input v-model="party.expedition.extra" class="grow" placeholder="Extra rewards (trophies, allies, information)" />
        </div>
        <p class="small muted">Book defaults: 6 xp and 3 dust for a successful expedition; about one camp per 3 expected fights (p40-41).</p>
        <div class="row gap wrap">
          <button :class="{ primary: confirm === 'start' }" @click="run('start')">{{ confirm === 'start' ? 'Confirm: set out' : 'Set out' }}</button>
          <button :class="{ primary: confirm === 'camp' }" :disabled="campsLeft <= 0" @click="run('camp')">{{ confirm === 'camp' ? 'Confirm: camp' : 'Camp' }}</button>
          <button :class="{ primary: confirm === 'win' }" @click="run('win')">{{ confirm === 'win' ? 'Confirm: success' : 'Goal met: interlude' }}</button>
          <button :class="{ primary: confirm === 'lose' }" class="ghost" @click="run('lose')">{{ confirm === 'lose' ? 'Confirm: no reward' : 'Abandon: interlude' }}</button>
        </div>
        <dl class="facts small" style="margin-top: 0.7rem">
          <dt>Set out</dt><dd>Everyone heals wounds, HP and strain and regains effort. Burdens stay. Pick a kit.</dd>
          <dt>Camp</dt><dd>Clear strain, regain effort and HP, lose personal resolve.</dd>
          <dt>Interlude</dt><dd>Heal strain, effort, HP and wounds, collect rewards, then heal burdens (3 segments each) and pursue ambitions.</dd>
        </dl>
      </div>

      <!-- RESOLVE -->
      <div class="card section-card">
        <h2>Party resolve</h2>
        <div class="tracker">
          <button class="small" @click="party.partyResolve = Math.max(0, party.partyResolve - 1)">−</button>
          <b>{{ party.partyResolve }}</b>
          <button class="small" @click="party.partyResolve++">+</button>
          <button class="small ghost" @click="party.partyResolve = 0">Fight over</button>
        </div>
        <p class="small muted">Goes up by 1 at the start of each round and drops to 0 after combat. Spending it on a limit break needs the group's consent (p99).</p>
      </div>
    </section>

    <aside>
      <!-- AMBITIONS -->
      <div class="card section-card">
        <h2>Group ambitions</h2>
        <div v-for="(a, i) in party.ambitions" :key="i" class="row-card card">
          <div class="grow">
            <b>{{ a.name }}</b>
            <div class="boxes"><span v-for="n in a.len" :key="n" class="box" :class="{ on: n <= a.value }" @click="a.value = a.value === n ? n - 1 : n"></span></div>
          </div>
          <button class="tiny ghost danger" @click="party.ambitions.splice(i, 1)">Remove</button>
        </div>
        <div v-if="party.ambitions.length < 3" class="row gap wrap small">
          <input v-model="newAmbition.name" class="grow" placeholder="New group ambition" @keyup.enter="addAmbition" />
          <select v-model.number="newAmbition.len"><option :value="4">4</option><option :value="6">6</option><option :value="10">10</option></select>
          <button class="small" @click="addAmbition">Add</button>
        </div>
        <p class="small muted">Up to 3. Finishing one in an interlude gives everyone 1 xp (p253).</p>
      </div>

      <!-- END OF SESSION -->
      <div class="card section-card">
        <h2>End of session</h2>
        <ol class="small"><li v-for="t in XP_TRIGGERS" :key="t">{{ t }}</li></ol>
        <div v-for="c in members" :key="c.id" class="row gap small">
          <span class="grow">{{ c.name || 'Unnamed' }}</span>
          <input v-model.number="sessionXp[c.id]" type="number" min="0" max="8" class="num tiny-num" placeholder="xp" />
        </div>
        <button v-if="members.length" class="small" :class="{ primary: confirm === 'session' }" @click="run('session')">
          {{ confirm === 'session' ? 'Confirm: add xp' : 'Add session xp' }}
        </button>
      </div>

      <!-- FIXTURES -->
      <div class="card section-card">
        <h2>Camp fixtures</h2>
        <div v-for="(f, i) in party.fixtures" :key="i" class="row gap small trait">
          <b>{{ f.name }}</b>
          <router-link v-if="fixtureByName(f.name)" :to="'/compendium/fixtures'" class="small">book text</router-link>
          <span class="grow muted">{{ f.notes }}</span>
          <button class="tiny ghost danger" @click="party.fixtures.splice(i, 1)">Remove</button>
        </div>
        <div class="row gap wrap small">
          <input v-model="newFixture.name" list="fixture-names" placeholder="Fixture" />
          <datalist id="fixture-names"><option v-for="x in FIXTURES" :key="x.name" :value="x.name">{{ x.purchase }}</option></datalist>
          <input v-model="newFixture.notes" class="grow" placeholder="Upgrades taken, notes" @keyup.enter="addFixture" />
          <button class="small" @click="addFixture">Add</button>
        </div>
        <p class="small muted">Start with one; buy more with dust during an interlude (p254). Pick from the book's list or write your own. Every fixture is in the <router-link to="/compendium/fixtures">Compendium</router-link>.</p>
      </div>

      <div v-if="party.log.length" class="card section-card">
        <h2>Log</h2>
        <ul class="small tight"><li v-for="(l, i) in party.log" :key="i"><span class="muted">{{ time(l.at) }}</span> {{ l.text }}</li></ul>
      </div>
      <div class="card section-card">
        <h2>Notes</h2>
        <textarea v-model="party.notes" placeholder="Quests, allies, rumours"></textarea>
      </div>
    </aside>
  </div>
</template>

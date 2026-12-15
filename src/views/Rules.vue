<script setup>
import { ACTIONS, ROLL_RESULTS, TRACKS, GRID_TERMS, XP_TRIGGERS, AMBITIONS, odds } from '../data/rules.js'
import KText from '../components/KText.vue'
const pct = (x) => Math.round(x * 100) + '%'
const BASIC = [
  { name: 'Standard move', cost: 'free action', text: 'Move up to your speed. Only orthogonal moves (no diagonals) unless something says otherwise.' },
  { name: 'Dash', cost: '1 action', text: 'Move half your speed, rounded up, ignoring engagement.' },
  { name: 'Light attack', cost: '1 action', text: 'Attack roll. On hit: [D] + fray. Miss: fray.' },
  { name: 'Heavy attack', cost: '2 actions', text: 'Attack roll. On hit: 2[D] + fray. Miss: fray.' },
  { name: 'Interact', cost: '1 action', text: 'Do something on the map that takes more than a moment: pull a lever, open a heavy door.' },
  { name: 'Rescue', cost: '1 action', text: 'Help an adjacent defeated ally back up. They heal to full HP, minus wounds.' },
  { name: 'Recover', cost: '2 actions', text: 'Cure yourself: gain 4 vigor (a vigor surge if bloodied), then save against all statuses.' },
]
</script>

<template>
  <h1>How to play ICON</h1>
  <p class="lead">ICON has two halves. Story play uses your <b>bond</b> and ten <b>story actions</b>. Grid fights use your <b>job</b>. Neither half affects the other, so a clumsy character can still be a terror in a fight.</p>
  <p class="small muted">Page numbers refer to the ICON 1.5 playtest PDF. Hover or tap a dotted word for its meaning.</p>

  <div class="two-col rules">
    <section class="card">
      <h2>Story play: the action roll</h2>
      <ol>
        <li>Say what you want to do and pick the story action that fits.</li>
        <li>The GM tells you the risk (what could go wrong) and the effect (how much you get done).</li>
        <li>Roll one d6 per dot in that action and keep the highest.</li>
      </ol>
      <table class="tbl">
        <tr v-for="r in ROLL_RESULTS" :key="r.roll"><th>{{ r.roll }}</th><td>{{ r.result }}</td></tr>
      </table>
      <p class="small">With 0 dots, roll 2d6 and keep the lowest. You can't crit with 0 dice. Bonus or penalty dice from any source cap at +2 or -2 on one roll.</p>
      <h3>Odds by dice</h3>
      <table class="tbl small">
        <tr><th>Dice</th><th>4 or better</th><th>Clean 6</th></tr>
        <tr v-for="n in [0, 1, 2, 3, 4, 5, 6]" :key="n"><td>{{ n }}</td><td>{{ pct(odds(n).partial) }}</td><td>{{ pct(odds(n).clean) }}</td></tr>
      </table>
      <h3>Getting more dice</h3>
      <ul>
        <li><b>Push:</b> spend 1 effort for +1 die.</li>
        <li><b>Aid:</b> spend 1 effort to give an ally +1 die. You share any consequences.</li>
        <li><b>Set up:</b> roll to create an opening for an ally. If it works they get +1 die or more effect.</li>
        <li><b>Team action:</b> a leader spends 2 effort and rolls once for the whole group.</li>
        <li><b>Tempt fate:</b> offer a bad consequence. If the GM agrees, take +1 die and the consequence happens anyway.</li>
      </ul>
      <p class="small"><b>Fortune rolls</b> are for safe tasks with no clear failure, like recalling lore or research. The result just says how good the outcome is.</p>
    </section>

    <section class="card">
      <h2>The ten story actions</h2>
      <dl class="facts">
        <template v-for="a in ACTIONS" :key="a.name"><dt>{{ a.name }}</dt><dd>{{ a.text }}</dd></template>
      </dl>
      <h2>Effort, strain and burdens</h2>
      <dl class="facts">
        <template v-for="t in TRACKS" :key="t.key"><dt>{{ t.name }}</dt><dd>{{ t.text }}</dd></template>
      </dl>
    </section>

    <section class="card">
      <h2>Grid fights: your turn</h2>
      <p>Turns alternate between a player character and a foe, starting with a player. On your turn you get a <b>standard move</b>, then <b>two actions</b> to spend on abilities. You can't use the same ability twice in a turn, and you make at most one attack per turn.</p>
      <p class="small">If you haven't gone yet this round, you can take a <b>slow turn</b> instead: you go after everyone else. Some abilities trigger on a slow turn.</p>
      <p class="small"><b>Interrupts</b> trigger outside the normal flow. Each has a per-round limit, and you can use only one interrupt on any single turn.</p>
      <h3>Basic abilities everyone has</h3>
      <dl class="facts">
        <template v-for="b in BASIC" :key="b.name"><dt>{{ b.name }} <span class="small muted">{{ b.cost }}</span></dt><dd><KText :text="b.text" /></dd></template>
      </dl>
      <h3>Attacking</h3>
      <p class="small">Roll a d20 and add your boons (+1d6 each, keep the highest) or curses. Match or beat the target's defense to hit. A total of 20 or more is a critical hit: add one more [D].</p>
      <h3>Moving</h3>
      <p class="small">Difficult terrain, climbing a level, or moving next to foes (engagement) each cost 1 extra space. Only the biggest penalty applies. You can move through allies but not end there.</p>
    </section>

    <section class="card">
      <h2>Grid terms</h2>
      <dl class="facts">
        <template v-for="g in GRID_TERMS" :key="g.term"><dt>{{ g.term }}</dt><dd>{{ g.text }}</dd></template>
      </dl>
      <p class="small">After a fight you heal to the next 25% mark on your HP bar, or to 50% if you were at 25% or lower. A camp heals you fully.</p>
      <h2>Limit break</h2>
      <p class="small">Every job has one big move. It costs resolve, which builds up each round you stay in the fight. Once per fight.</p>
    </section>

    <section class="card">
      <h2>Experience</h2>
      <p class="small">At the end of each session, check:</p>
      <ul class="small"><li v-for="x in XP_TRIGGERS" :key="x">{{ x }}</li></ul>
      <h3>Ambitions (p{{ AMBITIONS.page }})</h3>
      <p class="small">{{ AMBITIONS.text }}</p>
      <table class="tbl small">
        <tr><th>Length</th><th>Clock</th><th>xp</th></tr>
        <tr v-for="l in AMBITIONS.lengths" :key="l.len"><td>{{ l.label }}</td><td>{{ l.len }}</td><td>{{ l.xp }}</td></tr>
      </table>
    </section>
  </div>
</template>

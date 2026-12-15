<script setup>
import { CLASSES } from '../lib/data.js'
const SECTIONS = [
  { id: 'flow', title: 'How a session flows' },
  { id: 'narrative', title: 'Narrative play' },
  { id: 'tactical', title: 'Tactical combat' },
  { id: 'building', title: 'Building a character' },
  { id: 'habits', title: 'D&D habits to unlearn' },
]
function jump(id) {
  document.getElementById('g-' + id)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
}
const HABITS = [
  ['Ask for a check whenever you try something.', 'Just do it. Roll only when the outcome is unclear, risky or contested (p17).'],
  ['The DM sets a DC after you describe the action.', 'Before you roll, the GM tells you the risk (what could go wrong) and the effect (how much you can get done) (p17).'],
  ['A success is a success; a failure is a dead end.', 'Only a 6 is clean. A 4 or 5 succeeds with a cost, and a 1 to 3 brings the risk you were told about (p17, p29).'],
  ['Skill bonuses come from ability scores and proficiency.', 'No ability scores. Each of the ten actions has a rating from 0 to 4, and the rating is the number of d6 you roll (p17, p34).'],
  ['Hit points cover all harm.', 'Outside tactical combat, harm is strain. HP only exists in tactical combat (p29, p81).'],
  ['Roll initiative and wait your turn.', 'Turns alternate between a player character and a foe (p81).'],
  ['A missed attack does nothing.', 'Most attacks deal fray damage even on a miss (p94).'],
  ['Better gear means better stats.', 'Your job sets your HP, defense and damage. Gear is how you look and what you can attempt in the story. Power comes from relics (p82).'],
  ['Multiclassing costs you.', 'At levels 4 and 8 you can take a second or third job at no penalty, or go deeper in one (p112-113).'],
  ['Count arrows, rations, coins and hours.', 'ICON only tracks these things where they matter (p13).'],
  ['Every fight is played out on the grid.', 'The grid is for high-stakes violence. Smaller fights can be played as narrative scenes with clocks (p31-32).'],
]
</script>

<template>
  <div class="guide">
    <h1>Playing ICON, for D&D players</h1>
    <p class="lead">
      ICON has two modes of play, narrative play and tactical combat, and the book says there is next to zero overlap between their
      rules (p11). Most of what feels strange coming from D&D follows from that split.
    </p>
    <div class="ref-jump">
      <button v-for="s in SECTIONS" :key="s.id" class="small ghost" @click="jump(s.id)">{{ s.title }}</button>
    </div>

    <section :id="'g-flow'" class="card guide-sec">
      <h2>How a session flows</h2>
      <ol class="flow">
        <li><b>Narrative play</b> is the default. Talking, exploring, investigating and travelling all happen here, as a back and forth between the players and the GM (p17).</li>
        <li><b>Tension that only violence can answer</b> moves the game to <b>tactical combat</b>: a grid, a turn order and tighter rules. The GM should first establish the stakes, meaning what each side wants. If there's no clear answer, it probably isn't worth a tactical fight (p81).</li>
        <li>When the fight ends, play goes <b>back to narrative play</b>. You heal some HP after the fight, but wounds stay until you set out again (p85).</li>
      </ol>
      <h3>Around that loop</h3>
      <ul>
        <li><b>Expeditions:</b> the party sets out to accomplish a goal. You can <b>camp</b> along the way to recover strain, effort and HP (p39-41, p253).</li>
        <li><b>Interludes:</b> a longer pause between expeditions to heal, work on ambitions and level up (p42).</li>
        <li><b>Session end:</b> everyone checks their xp triggers. Level 0 characters reach level 1 after the first session (p15, p44).</li>
        <li><b>Chapters:</b> a campaign has three chapters of four levels each. You can't level past the chapter the campaign is in (p11, p15).</li>
      </ul>
          <router-link class="small" :to="'/rules/expeditions'">Read the full rules →</router-link>
    </section>

    <section :id="'g-narrative'" class="card guide-sec">
      <h2>Narrative play</h2>
      <p>Narrative play is closer to Blades in the Dark than to D&D's skill checks. The procedure is:</p>
      <ol>
        <li>Say what you want to do, and pick one of your ten actions that fits it.</li>
        <li>The GM sets the <b>risk</b> (controlled, risky or desperate) and the <b>effect</b>.</li>
        <li>Roll one d6 per point in that action and keep the highest. 1 to 3 fails and brings the risk, 4 or 5 succeeds at a cost, a 6 is a clean success, and two 6s is a critical (p17).</li>
      </ol>
      <h3>What's different</h3>
      <ul>
        <li><b>Consequences are normal.</b> Any result except a 6 can come with a complication, and the book expects that to happen "fairly often" (p29). This is how the story moves, so a 4 or 5 isn't you doing badly.</li>
        <li><b>Strain replaces HP here.</b> Harm in narrative play is strain: about 1 for a controlled action, 2 for a risky one, 4 for a desperate one. Fill your strain and take more, and you break and take a burden (p29-30).</li>
        <li><b>Effort is your resource.</b> Spend it to push (+1 die), to aid an ally, or to lead a team action where one roll covers the whole group (p34).</li>
        <li><b>Players have the initiative.</b> The game prefers to move through dungeons, travel and puzzles quickly and narratively, not room by room (p13).</li>
        <li><b>Clocks</b> track bigger obstacles and threats, including fights you don't take to the grid (p26-27, p32).</li>
        <li><b>Your bond</b> drives this half. Ideals earn you xp, and bond powers bend the narrative rules (p34-35).</li>
      </ul>
          <router-link class="small" :to="'/rules/narrative'">Read the full rules →</router-link>
    </section>

    <section :id="'g-tactical'" class="card guide-sec">
      <h2>Tactical combat</h2>
      <p>Tactical combat is closer to a tactics video game than to D&D combat. It's for fights where the stakes are high and the outcome matters (p31, p81).</p>
      <ul>
        <li><b>Turns alternate.</b> A player character goes, then a foe, then another player character, and so on. No initiative roll (p81).</li>
        <li><b>Your turn:</b> a standard move, then two actions to spend on abilities. You can't use the same ability twice in a turn, and you can make at most one attack per turn.</li>
        <li><b>Rolls:</b> attacks are a d20 against the target's defense. Saves are a d20 needing 10 or more. Boons and curses add or subtract the best d6 from the total, so there's no advantage or disadvantage (p12).</li>
        <li><b>You always do something.</b> Most attacks deal fray damage even on a miss (p94).</li>
        <li><b>Positioning is the game.</b> Shoving, terrain, areas, marks and combos matter more than raw damage. Read your abilities for triggered effects.</li>
        <li><b>Resolve and limit breaks:</b> resolve builds each round, and your job's limit break spends it (p99).</li>
        <li><b>Defeat:</b> at 0 HP you're defeated and take a wound. An ally can rescue you (p81).</li>
      </ul>
      <p class="small muted">The book gives two rules for healing after a fight. See the Appendix in Quick reference.</p>
          <router-link class="small" :to="'/rules/tactical'">Read the full rules →</router-link>
    </section>

    <section :id="'g-building'" class="card guide-sec">
      <h2>Building a character</h2>
      <p>A character is two separate halves. Neither one affects the other, so a timid scholar can be a frontline wall in tactical combat (p11, p34, p81).</p>
      <div class="grid cards2">
        <div class="card inner">
          <h3>Bond: who you are</h3>
          <p class="small">Narrative play only. Your bond sets your effort and strain, your ideals, and your bond powers, and it gives 2 points in an action. Then add 4 more points, with none above 3 at level 0 (p15, p34).</p>
        </div>
        <div class="card inner">
          <h3>Job: how you fight</h3>
          <p class="small">Tactical combat only. Your job's class sets your HP, defense, speed and damage. Your job adds traits and a limit break, and you pick two abilities from it (p81, p112).</p>
        </div>
      </div>
      <h3>The four classes</h3>
      <ul>
        <li v-for="k in CLASSES" :key="k.name"><b :style="{ '--cc': k.color }" data-cc>{{ k.name }}</b>: {{ k.tagline }}.</li>
      </ul>
      <h3>How building differs from D&D</h3>
      <ul>
        <li><b>No stats to roll or optimise.</b> Your narrative competence is your action points. Your combat numbers come from your class.</li>
        <li><b>Gear is mostly flavour.</b> Your sword, armour and look are up to you. Lasting power comes from relics, which you grow with dust (p82).</li>
        <li><b>Builds are a loadout.</b> You can know more abilities than you carry, but you bring at most 6 on an expedition. At least half of them must match your job's class, and you can swap between expeditions (p112).</li>
        <li><b>Choices stay open.</b> Talents are one-or-the-other picks. At levels 4 and 8 you can train broadly (a new job) or deeply (mastery). In an interlude you can refocus and rebuild for dust (p112-113).</li>
        <li><b>Jobs fill roles.</b> Each class leans into a role, and many abilities set up allies through shoves, marks and triggered effects, so it pays to plan builds together.</li>
      </ul>
          <router-link class="small" :to="'/rules/creation'">Read the full rules →</router-link>
    </section>

    <section :id="'g-habits'" class="card guide-sec">
      <h2>D&D habits to unlearn</h2>
      <table class="tbl habits">
        <tr><th>In D&D</th><th>In ICON</th></tr>
        <tr v-for="(h, i) in HABITS" :key="i"><td>{{ h[0] }}</td><td>{{ h[1] }}</td></tr>
      </table>
    </section>
  </div>
</template>

// Quick reference entries. Each entry: title, one-line summary, optional body lines, page.
// Body lines starting with "- " render as bullets.
import { ACTIONS, ROLL_RESULTS, TRACKS, GRID_TERMS, XP_TRIGGERS, AMBITIONS } from './rules.js'
import { ADVANCE_RULES } from '../lib/advance.js'

const BASIC = [
  { name: 'Standard move', cost: 'free action', text: 'Move up to your speed. Only orthogonal moves (no diagonals) unless something says otherwise.' },
  { name: 'Dash', cost: '1 action', text: 'Move half your speed, rounded up, ignoring engagement.' },
  { name: 'Light attack', cost: '1 action', text: 'Attack roll. On hit: [D] + fray. Miss: fray.' },
  { name: 'Heavy attack', cost: '2 actions', text: 'Attack roll. On hit: 2[D] + fray. Miss: fray.' },
  { name: 'Interact', cost: '1 action', text: 'Do something on the map that takes more than a moment: pull a lever, open a heavy door.' },
  { name: 'Rescue', cost: '1 action', text: 'Help an adjacent defeated ally back up. They heal to full HP, minus wounds.' },
  { name: 'Recover', cost: '2 actions', text: 'Cure yourself: gain 4 vigor (a vigor surge if bloodied), then save against all statuses.' },
]

export const REFERENCE = [
  {
    id: 'narrative',
    title: 'Narrative play',
    entries: [
      {
        title: 'Action roll',
        summary: 'Say what you do, the GM sets the risk and effect, roll one d6 per point in the action and keep the highest.',
        body: [
          '- Say what you want to do and pick the action that fits.',
          '- The GM tells you the risk (what could go wrong) and the effect (how much you get done).',
          '- Roll one d6 per point in that action and keep the highest.',
          ...ROLL_RESULTS.map((r) => `- ${r.roll}: ${r.result}`),
          'With 0 points, roll 2d6 and keep the lowest. You can’t crit with 0 dice. Bonus or penalty dice from all sources cap at +2 or -2 on one roll.',
        ],
      },
      { title: 'Push', summary: 'Spend 1 effort for +1 die.' },
      { title: 'Aid', summary: 'Spend 1 effort to give an ally +1 die. You share any consequences.' },
      { title: 'Set up', summary: 'Roll to create an opening for an ally. If it works they get +1 die or more effect.' },
      { title: 'Team action', summary: 'A leader spends 2 effort and rolls once for the whole group.' },
      { title: 'Tempt fate', summary: 'Offer a bad consequence. If the GM agrees, take +1 die and the consequence happens anyway.' },
      { title: 'Fortune roll', summary: 'For safe tasks with no clear failure, like recalling lore. The result says how good the outcome is.' },
      ...TRACKS.map((t) => ({ title: t.name, summary: t.text })),
    ],
  },
  {
    id: 'actions',
    title: 'The ten actions',
    entries: ACTIONS.map((a) => ({ title: a.name, summary: a.text, action: a.name })),
  },
  {
    id: 'tactical',
    title: 'Tactical combat',
    entries: [
      {
        title: 'Your turn',
        summary: 'A standard move, then two actions. One attack per turn, and no ability twice in a turn.',
        body: ['Turns alternate between a player character and a foe, starting with a player.'],
      },
      { title: 'Slow turn', summary: 'If you haven’t gone yet this round, you can go after everyone else instead. Some abilities trigger on it.' },
      { title: 'Interrupts', summary: 'Trigger outside the normal flow. Each has a per-round limit, and only one interrupt can be used on any single turn.' },
      {
        title: 'Attack roll',
        summary: 'Roll a d20 plus boons or curses; meet the target’s defense to hit. 20 or more is a critical hit.',
        body: ['Boons add +1d6 each and you keep the highest; curses subtract the same way. A critical hit adds one more [D].'],
      },
      { title: 'Moving', summary: 'Difficult terrain, climbing a level, or engagement each cost 1 extra space. Only the biggest penalty applies.', body: ['You can move through allies but not end your move in their space.'] },
      ...BASIC.map((b) => ({ title: b.name, summary: `${b.cost}. ${b.text}` })),
      ...GRID_TERMS.map((g) => ({ title: g.term, summary: g.text })),
      { title: 'After a fight', summary: 'Heal to the next 25% mark on your HP bar, or to 50% if you were at 25% or lower.', page: 85 },
      { title: 'Limit break', summary: 'Your job’s big move. Costs resolve, which builds each round. Once per fight.', page: 99 },
      { title: 'Party resolve', summary: 'Goes up by 1 at the start of each round and drops to 0 after combat. Spending it on a limit break needs the group’s consent.', page: 99 },
    ],
  },
  {
    id: 'downtime',
    title: 'Expeditions, camps and interludes',
    entries: [
      { title: 'Expedition', summary: 'A job with a goal. Success pays 6 xp and 3 dust by default; plan about one camp per three fights.', page: 40 },
      { title: 'Setting out', summary: 'Heals wounds, HP, strain and effort. Burdens stay.', page: 40 },
      { title: 'Camp', summary: 'Clear strain, regain effort and HP, lose personal resolve.', page: 253 },
      { title: 'Interlude', summary: 'Time between expeditions: heal, work on ambitions, refocus, level up.', page: 42 },
    ],
  },
  {
    id: 'progress',
    title: 'Experience and levels',
    entries: [
      { title: 'XP at the end of each session', summary: 'Ideals, being tested, finishing ambitions, invoking a burden.', body: XP_TRIGGERS.map((x) => '- ' + x) },
      {
        title: 'Ambitions',
        summary: AMBITIONS.text,
        page: AMBITIONS.page,
        body: AMBITIONS.lengths.map((l) => `- ${l.label}: ${l.len}-segment clock, ${l.xp} xp`),
      },
      { title: 'Levelling up', summary: ADVANCE_RULES.xp, page: 14 },
      { title: 'Ability points (ap)', summary: ADVANCE_RULES.ap, page: 113 },
      { title: 'Mastery', summary: ADVANCE_RULES.mastery, page: 113 },
      { title: 'Chapters', summary: ADVANCE_RULES.chapter, page: 113 },
      { title: 'Loadout', summary: ADVANCE_RULES.loadout, page: 112 },
      { title: 'New jobs', summary: ADVANCE_RULES.jobs, page: 113 },
      { title: 'Action ratings', summary: ADVANCE_RULES.actions, page: 47 },
      { title: 'Refocus', summary: ADVANCE_RULES.refocus, page: 113 },
      { title: 'Relics', summary: ADVANCE_RULES.relics },
    ],
  },
]

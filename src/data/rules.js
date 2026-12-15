// Hand-written rules content for players. Page numbers refer to the ICON 1.5 playtest PDF.
// Wording follows the project's player handout: "story action" = the ten actions,
// "turn action" = one of your two actions per grid turn, "tier" = the book's "chapter".

export const ACTIONS = [
  { name: 'Traverse', text: 'Get somewhere: run a rooftop, lose a tail, drive the back lanes.' },
  { name: 'Sense', text: 'Notice things: spot the watcher, feel the magic, catch the lie in a room.' },
  { name: 'Study', text: 'Look closely: read a scene, research a ritual, decode a ledger.' },
  { name: 'Smash', text: 'Use force: kick in the door, blast the circle, wreck the car.' },
  { name: 'Endure', text: 'Hold out: take the hit, stay awake, resist the pull of a ward.' },
  { name: 'Excel', text: 'Be precise and agile: a perfect shot, a tricky climb, sleight of body.' },
  { name: 'Sneak', text: 'Go unseen: slip past security, plant the bug, pick a pocket.' },
  { name: 'Charm', text: 'Persuade: talk down a witness, smooth over a council, make a friend.' },
  { name: 'Command', text: 'Force it: intimidate, take charge of a scene, run your people.' },
  { name: 'Tinker', text: 'Build or break things: hack, fix, rig a trap, disable an alarm.' },
]

// A modern read for each bond, from the player handout. Suggestions only.
export const BOND_MODERN = {
  pathfinder: 'Courier, parkour runner, the one who knows every back route',
  seeker: 'Occult researcher, detective, archivist',
  mighty: 'Bouncer, ex-soldier, the muscle',
  wolf: 'Lone operator, hunter, sharpshooter',
  harlequin: 'Con artist, fixer, performer',
  highborn: 'Old money, an insider, a family with a name',
  mender: 'Medic, mechanic, the team’s support',
  brave: 'Beat cop, firefighter, the one who goes in first',
  broker: 'Dealmaker, organiser, owns a business',
  elder: 'Veteran, mentor, been doing this longest',
  outsider: 'New in town, or from somewhere stranger',
  dreamer: 'Idealist, visionary, chasing something bigger',
}

export const ROLL_RESULTS = [
  { roll: '1 to 3', result: 'It goes wrong. You take the consequence.' },
  { roll: '4 or 5', result: 'You get it, with a cost.' },
  { roll: '6', result: 'You get it clean.' },
  { roll: 'Two 6s', result: 'Critical: extra effect.' },
]

// Chance of at least a partial success (4+) and of a clean success (6) for a pool size.
export function odds(dice) {
  if (dice <= 0) return { partial: 0.25, clean: 1 / 36 } // roll 2d6, keep the lowest
  return { partial: 1 - Math.pow(0.5, dice), clean: 1 - Math.pow(5 / 6, dice) }
}

export const CREATION = {
  page: 46,
  dotsTotal: 4,
  maxAtLevel0: 3,
  bondActionBonus: 2,
  dotGuide: [
    { n: 1, label: 'Background', hint: 'Where you come from: your upbringing, family or community.' },
    { n: 2, label: 'Personal qualities', hint: 'What you are like as a person.' },
    { n: 1, label: 'Life experience', hint: 'Work, travels, education: what you have done so far.' },
  ],
  abilityTip: 'Not sure? The book suggests taking the first two abilities listed for your job (p112). You will get more at level 1.',
  jobVsBond: 'Your job only matters on the grid, and your bond and story actions only matter off it. A clumsy character can still be a whirlwind in a fight (p46).',
}

export const AMBITIONS = {
  page: 43,
  text: 'Ambitions are personal goals or projects you work on between jobs. You can hold one of each length. Clearing one earns xp.',
  lengths: [
    { len: 4, label: 'Minor', xp: 1 },
    { len: 6, label: 'Major', xp: 2 },
    { len: 10, label: 'Epic', xp: 3 },
  ],
}

export const XP_TRIGGERS = [
  'Did you fulfil at least one of your ideals? 1 xp. Two or more? 2 xp.',
  'Was your character challenged or tested, in a fight or otherwise? 1 xp. Several times? 2 xp.',
  'Did you finish an ambition (yours or the group’s)? 1 to 3 xp.',
  'Did you invoke a burden at least once? 1 xp.',
]

export const TRACKS = [
  { key: 'effort', name: 'Effort', text: 'What you spend to push (+1 die), aid a teammate, or lead a team action. Comes back at a camp or interlude, and through your bond’s second wind.' },
  { key: 'strain', name: 'Strain', text: 'Harm of every kind outside grid fights. A controlled action that goes wrong costs about 1, a risky one 2, a desperate one 4. Fill it and take more, and you break.' },
  { key: 'burdens', name: 'Burdens', text: 'Lasting harm you take when you break. Pick which story actions it affects: they roll at -1 die until it heals. Invoking a burden to get into trouble earns xp.' },
]

export const GRID_TERMS = [
  { term: 'HP', text: 'Hit points. Only exist in grid fights.' },
  { term: 'VIT', text: 'Vitality. How much vigor you gain at once.' },
  { term: 'Vigor', text: 'A shield over your HP. Damage hits vigor first. You lose it all at the end of a fight.' },
  { term: 'Defense', text: 'What a foe’s d20 attack roll has to reach to hit you.' },
  { term: 'Speed', text: 'Spaces you can move with your standard move. Dash is a separate, shorter move that ignores engagement.' },
  { term: 'Fray', text: 'Flat damage added to your attacks. A miss still deals fray damage.' },
  { term: 'Damage die [D]', text: 'Your class damage die. Roll it when an ability says [D].' },
  { term: 'Wounds', text: 'Taken when you are defeated in a fight. Each wound cuts max HP by 25%. Four wounds and the character is out of the story.' },
  { term: 'Resolve', text: 'Builds up during a fight and pays for your limit break.' },
  { term: 'Bloodied', text: 'At half HP or less. Many abilities get stronger against bloodied targets.' },
]

export const POWER_TERMS = [
  { term: 'Knack', text: 'A specific area of skill. When it applies to a roll, you get +1 die (p35).' },
  { term: '1/session', text: 'Usable that many times per game session. Uses come back at the start of the next session (p35).' },
  { term: 'Tier scaling', text: 'Some powers grow at tier II and III (the book says chapter II and III). At level 0 you are in tier I.' },
  { term: 'Gambit', text: 'Once you have four powers from your own bond, you can take one power from any other bond instead (p35). Not available at level 0.' },
]

export const GEAR = {
  page: 35,
  text: [
    'Everyone always has the basic gear an adventurer would carry: clothes, a weapon, money, food. Gear is mostly story colour; it can change what you can attempt, or make a roll less risky.',
    'Each time you set out on a job, you pick ONE of your bond’s kits to bring and can use anything in it. Or make a custom kit of any three items from your bond’s kits.',
    'Loose gear is stuff you pick up during play. You can carry two pieces of it on a job.',
  ],
  reskin: 'The kits are written for the book’s fantasy world. Your GM may swap items for modern equivalents (a phone for a journal, a car for a mount).',
}

// Proposed starter guidance. The book rates classes, not jobs; these job picks read each job's Playstyle text.
export const STARTER_PICKS = {
  'Demon Slayer': 'Good first job: attack every other turn for a slow but reliable rhythm.',
  Freelancer: 'Good first job: one clear rule of thumb, fight from exactly range 3.',
  Geomancer: 'Good first job: big, slow area hits that reward teamwork.',
  Harvester: 'Good first support job: rewards attacking, so it plays like a fighter.',
}
export const HARDER_STARTS = {
  Seer: 'Harder start: uses a card deck mechanic, and the book calls it high complexity.',
  Fool: 'Harder start: lots of dice stacking and gambles to track.',
  Colossus: 'Harder start: gets stronger at low HP, so mistakes are costly.',
  Knave: 'Harder start: inflicts statuses on itself on purpose.',
}

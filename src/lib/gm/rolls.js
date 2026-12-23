// Roll prompts and results in the book's terms (p17-20, p29).
import { plain } from './discord.js'

export const RISKS = ['controlled', 'risky', 'desperate']
export const EFFECTS = ['weak', 'normal', 'powerful']
export const DICE_CAP = 2

// GM reminders: strain by risk (p30) and clock segments by effect (p27).
export const STRAIN = { controlled: 1, risky: 2, desperate: 4 }
export const SEGMENTS = { weak: 1, normal: 2, powerful: 3 }

export const OUTCOMES = {
  action: [
    { id: 'fail', dice: '1-3', label: 'Fail + consequence' },
    { id: 'partial', dice: '4-5', label: 'Success with a cost' },
    { id: 'success', dice: '6', label: 'Success' },
    { id: 'critical', dice: '6, 6', label: 'Critical' },
  ],
  fortune: [
    { id: 'fail', dice: '1-3', label: 'Poor' },
    { id: 'partial', dice: '4-5', label: 'Expected' },
    { id: 'success', dice: '6', label: 'Good' },
    { id: 'critical', dice: '6, 6', label: 'Excellent' },
  ],
}

// `rating` is the action rating after burdens, `extra` the GM's or helpers' boons and curses.
export function poolFor(rating, extra = 0) {
  const capped = Math.max(-DICE_CAP, Math.min(DICE_CAP, extra))
  return Math.max(0, rating + capped)
}

// 1 boon is +1d6 and 1 curse is -1d6 (p17).
export function extraLabel(extra) {
  const count = Math.abs(extra)
  return `${extra > 0 ? '+' : ''}${count} ${extra > 0 ? 'boon' : 'curse'}${count > 1 ? 's' : ''}`
}

export function readDice(dice, pool) {
  if (pool <= 0) return outcomeOf(Math.min(...dice))
  return dice.filter((d) => d === 6).length >= 2 ? 'critical' : outcomeOf(Math.max(...dice))
}
const outcomeOf = (die) => (die >= 6 ? 'success' : die >= 4 ? 'partial' : 'fail')

// The Discord text for a prompt: what to roll and any boons or curses. Players know their own dice,
// so it leaves out how many they have and how to roll them.
export function promptText({ kind, action, people, risk, effect, extra = 0, why = '', stakes = '' }) {
  const names = people.map((p) => `**${plain(p.name)}**`).join(', ')
  const lines = [`🎲 ${names ? `${names}: ` : ''}roll **${action}**${kind === 'fortune' ? ' (fortune roll)' : ''}.`]
  if (stakes.trim()) lines.push(stakes.trim())
  if (kind === 'action') lines.push(`Risk: **${risk}**. Effect: **${effect}**.`)
  if (extra) lines.push(`**${extraLabel(extra)}**${why.trim() ? `: ${why.trim()}` : ''}`)
  return lines.join('\n')
}

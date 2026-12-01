// A child's own communication over time, from the messages spoken on this device: how many
// pictures each message holds, how many different words the child uses and which words are new.
// The child is compared only with their own earlier weeks, never with other children. This is a
// record for the teacher or therapist to interpret with what they see in class, not an assessment
// of language or a score. Every board mode counts, including child mode, where one tap is a
// one-picture message; picture-finding game rounds are kept elsewhere and do not count.
import { completedMessages } from '../storage/messages.js'

const DAY_MS = 24 * 60 * 60 * 1000
export const RECENT_DAYS = 14
export const WEEKS_SHOWN = 8

// When the recent record suggests the next stage is worth discussing. These are prompts for the
// adults, deliberately simple and visible, not validated developmental criteria: the teacher
// decides. A stage is discussed only after enough recent messages to say anything at all.
export const NEXT_STAGE_SIGNS = Object.freeze({
  1: Object.freeze({ minMessages: 10, minWords: 10 }),
  2: Object.freeze({ minMessages: 10, pictures: 2, share: 0.5 }),
  3: Object.freeze({ minMessages: 10, pictures: 3, share: 0.3 })
})

// The pictures a spoken message ended with: corrections remove the last picture, and clearing
// the message (a correction with context 'clear') removes them all.
export function finalWords(events) {
  const words = []
  for (const event of events) {
    if (event.action_type === 'select') words.push(event.symbol_key)
    else if (event.action_type === 'correct') {
      if (event.context === 'clear') words.length = 0
      else words.pop()
    }
  }
  return words
}

// Monday 00:00 local time of the week holding `date`.
export function weekStart(date) {
  const day = new Date(date)
  day.setHours(0, 0, 0, 0)
  day.setDate(day.getDate() - ((day.getDay() + 6) % 7))
  return day
}

function summarise(messages, firstUse, from, to) {
  const inside = messages.filter(m => m.at >= from && m.at < to)
  const words = new Set(inside.flatMap(m => m.words))
  const lengths = inside.map(m => m.words.length)
  const atLeast = n => (inside.length ? lengths.filter(length => length >= n).length / inside.length : 0)
  return {
    messages: inside.length,
    pictures_per_message: inside.length ? lengths.reduce((sum, n) => sum + n, 0) / inside.length : 0,
    longest: lengths.length ? Math.max(...lengths) : 0,
    two_or_more: atLeast(2),
    three_or_more: atLeast(3),
    different_words: words.size,
    new_words: [...words].filter(key => firstUse.get(key) >= from && firstUse.get(key) < to)
  }
}

// `messages` are completed messages with their events in action order (storage/messages.js).
export function computeProgress(messages, { now = new Date(), weeks = WEEKS_SHOWN, recentDays = RECENT_DAYS } = {}) {
  const spoken = messages
    .map(m => ({ at: new Date(m.spoken_at), mode: m.board_mode, words: finalWords(m.events ?? []) }))
    .filter(m => m.words.length && !Number.isNaN(m.at.getTime()) && m.at <= now)
    .sort((a, b) => a.at - b.at)
  const firstUse = new Map()
  for (const m of spoken) for (const key of m.words) if (!firstUse.has(key)) firstUse.set(key, m.at)

  const thisWeek = weekStart(now)
  const end = new Date(now.getTime() + 1)
  const weekly = Array.from({ length: weeks }, (_, i) => {
    const from = new Date(thisWeek); from.setDate(from.getDate() - 7 * (weeks - 1 - i))
    const to = new Date(from); to.setDate(to.getDate() + 7)
    return { week_start: from.toISOString(), ...summarise(spoken, firstUse, from, to < end ? to : end) }
  })
  const recentFrom = new Date(now.getTime() - recentDays * DAY_MS)
  const recent = summarise(spoken, firstUse, recentFrom, end)
  recent.new_words.sort((a, b) => firstUse.get(b) - firstUse.get(a))
  return {
    total_messages: spoken.length,
    different_words: firstUse.size,
    longest: spoken.length ? Math.max(...spoken.map(m => m.words.length)) : 0,
    first_message: spoken[0]?.at.toISOString() ?? null,
    recent,
    weekly
  }
}

// Whether the recent record meets the prompt for discussing the stage after `stage`, and which
// part of it does. Stage 4 is the whole board, so it has no next stage.
export function nextStageSign(stage, recent) {
  const sign = NEXT_STAGE_SIGNS[stage]
  if (!sign || recent.messages < sign.minMessages) return null
  if (sign.minWords) return recent.different_words >= sign.minWords ? { stage: stage + 1, words: recent.different_words } : null
  const share = sign.pictures === 2 ? recent.two_or_more : recent.three_or_more
  return share >= sign.share ? { stage: stage + 1, pictures: sign.pictures, share } : null
}

export async function getProgress(profileId, options) {
  return computeProgress(await completedMessages(profileId), options)
}

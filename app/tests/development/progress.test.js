import 'fake-indexeddb/auto'
import { beforeEach, describe, expect, it } from 'vitest'
import { db } from '../../src/storage/db.js'
import { finaliseMessage, logAction, startDraft } from '../../src/storage/messages.js'
import { computeProgress, finalWords, getProgress, nextStageSign, weekStart } from '../../src/development/progress.js'

const select = symbol_key => ({ action_type: 'select', symbol_key })
const correct = (context = null) => ({ action_type: 'correct', context })
const message = (spoken_at, events, board_mode = 'static') => ({ spoken_at, board_mode, events: [...events, { action_type: 'speak' }] })
const words = (...keys) => keys.map(select)
// Wednesday 18 November 2026, midday local time.
const NOW = new Date(2026, 10, 18, 12)
const daysAgo = n => new Date(NOW.getTime() - n * 86400000).toISOString()

describe('finalWords', () => {
  it('keeps the pictures a message ended with after corrections and clearing', () => {
    expect(finalWords([select('I'), select('WANT'), correct(), select('LIKE'), select('WATER')])).toEqual(['I', 'LIKE', 'WATER'])
    expect(finalWords([select('I'), select('WANT'), correct('clear'), select('NO')])).toEqual(['NO'])
    expect(finalWords([correct(), select('YES')])).toEqual(['YES'])
  })
})

describe('computeProgress', () => {
  it('counts weeks from Monday and compares the child only with their own earlier weeks', () => {
    expect(weekStart(NOW)).toEqual(new Date(2026, 10, 16))
    const progress = computeProgress([
      message(daysAgo(30), words('WATER'), 'child'),
      message(daysAgo(29), words('WATER'), 'child'),
      message(daysAgo(9), words('WANT', 'WATER')),
      message(daysAgo(2), words('I', 'WANT', 'MILK')),
      message(daysAgo(1), words('I', 'NOT', 'LIKE', 'MILK'), 'predictive')
    ], { now: NOW })
    expect(progress).toMatchObject({ total_messages: 5, different_words: 6, longest: 4 })
    expect(progress.weekly).toHaveLength(8)
    expect(progress.weekly.at(-1)).toMatchObject({ messages: 2, longest: 4, two_or_more: 1, three_or_more: 1, different_words: 5 })
    expect(progress.weekly.at(-1).pictures_per_message).toBe(3.5)
    expect(progress.weekly.at(-1).new_words.sort()).toEqual(['I', 'LIKE', 'MILK', 'NOT'])
    expect(progress.recent).toMatchObject({ messages: 3, longest: 4 })
    expect(progress.recent.pictures_per_message).toBeCloseTo(3)
    // Newest first: words first used yesterday come before those first used two days ago.
    expect(progress.recent.new_words.slice(0, 2).sort()).toEqual(['LIKE', 'NOT'])
    expect(progress.recent.new_words).not.toContain('WATER')
  })

  it('ignores messages cleared to nothing and messages after "now"', () => {
    const progress = computeProgress([
      message(daysAgo(1), [select('I'), correct('clear')]),
      message(new Date(NOW.getTime() + 3600000).toISOString(), words('YES'))
    ], { now: NOW })
    expect(progress).toMatchObject({ total_messages: 0, different_words: 0, longest: 0, first_message: null })
  })
})

describe('nextStageSign', () => {
  const recent = (messages, extra) => ({ messages, different_words: 0, two_or_more: 0, three_or_more: 0, ...extra })
  it('prompts a discussion only after enough recent messages, and never past the whole board', () => {
    expect(nextStageSign(1, recent(9, { different_words: 12 }))).toBeNull()
    expect(nextStageSign(1, recent(12, { different_words: 12 }))).toEqual({ stage: 2, words: 12 })
    expect(nextStageSign(2, recent(12, { two_or_more: 0.4 }))).toBeNull()
    expect(nextStageSign(2, recent(12, { two_or_more: 0.5 }))).toMatchObject({ stage: 3, pictures: 2 })
    expect(nextStageSign(3, recent(12, { three_or_more: 0.3 }))).toMatchObject({ stage: 4, pictures: 3 })
    expect(nextStageSign(4, recent(50, { three_or_more: 1 }))).toBeNull()
    expect(nextStageSign(undefined, recent(50))).toBeNull()
  })
})

describe('getProgress', () => {
  beforeEach(async () => { await db.messages.clear(); await db.tap_events.clear() })
  it('reads the spoken messages stored for one child on this device', async () => {
    const spoken = async (profile, keys) => {
      const id = await startDraft(profile, 'static', daysAgo(1))
      let index = 0
      for (const key of keys) await logAction(id, index++, 'select', { symbol_key: key, ts: daysAgo(1) })
      await logAction(id, index++, 'speak', { ts: daysAgo(1) })
      await finaliseMessage(id, index)
    }
    await spoken('local-a', ['I', 'WANT', 'WATER'])
    await spoken('local-b', ['NO'])
    await startDraft('local-a', 'static', daysAgo(1)) // a draft never spoken does not count
    const progress = await getProgress('local-a', { now: NOW })
    expect(progress).toMatchObject({ total_messages: 1, different_words: 3, longest: 3 })
  })
})

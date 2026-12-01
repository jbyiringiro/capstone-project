import { describe, expect, it } from 'vitest'
import { DEFAULT_PREFERENCES, normalisePreferences } from '../../src/storage/board-preferences.js'
import { FIRST_STAGE_PICTURES, STAGES, matchesStage, stageById, stageSettings } from '../../src/development/stages.js'

const withStage = (id, base = DEFAULT_PREFERENCES) => normalisePreferences({ ...base, ...stageSettings(id, base) })

describe('communication stages', () => {
  it('lists four stages in order, each explaining what the child, the adult and the board do', () => {
    expect(STAGES.map(stage => stage.id)).toEqual([1, 2, 3, 4])
    for (const stage of STAGES) for (const field of ['rw', 'en', 'child', 'adult', 'board']) expect(stage[field].length).toBeGreaterThan(5)
    expect(stageById(0)).toBeNull()
  })

  it('starts with child mode and at most four large pictures, keeping the ones the caregiver chose', () => {
    const settings = stageSettings(1, DEFAULT_PREFERENCES)
    expect(settings).toMatchObject({ stage: 1, childMode: true, speakOnTap: true, childPreset: 'custom' })
    expect(settings.childBoard).toEqual(DEFAULT_PREFERENCES.childBoard.slice(0, FIRST_STAGE_PICTURES))
    const two = { ...DEFAULT_PREFERENCES, childPreset: 'custom', childBoard: ['WATER', 'PLAY'] }
    expect(stageSettings(1, two)).toMatchObject({ childBoard: ['WATER', 'PLAY'], childPreset: 'custom' })
  })

  it('grows the board from six large pictures to the whole screen, with helpers added along the way', () => {
    expect(stageSettings(2, DEFAULT_PREFERENCES)).toMatchObject({ childMode: false, gridSize: 6, relatedWords: true, sentenceSpeech: true, personalSuggestions: false })
    expect(stageSettings(3, DEFAULT_PREFERENCES)).toMatchObject({ childMode: false, gridSize: 12, relatedWords: true, sentenceSpeech: true })
    expect(stageSettings(4, DEFAULT_PREFERENCES)).toMatchObject({ childMode: false, gridSize: 'auto', personalSuggestions: true })
    expect(STAGES.map(stage => stage.mode)).toEqual([null, 'static', 'predictive', 'predictive'])
    expect(() => stageSettings(5, DEFAULT_PREFERENCES)).toThrow(RangeError)
  })

  it('never limits message length: no stage sets anything about how many pictures a message holds', () => {
    for (const stage of STAGES) {
      const keys = Object.keys(stageSettings(stage.id, DEFAULT_PREFERENCES))
      expect(keys.filter(key => /length|max|limit/i.test(key))).toEqual([])
    }
  })

  it('leaves settings a stage does not name as the caregiver set them', () => {
    const own = { ...DEFAULT_PREFERENCES, realisticImages: false, motion: false, environment: 'meal' }
    expect(withStage(3, own)).toMatchObject({ realisticImages: false, motion: false, environment: 'meal', stage: 3 })
  })

  it('knows when a caregiver has changed a stage by hand', () => {
    const three = withStage(3)
    expect(matchesStage(three, 'predictive')).toBe(true)
    expect(matchesStage(three, 'static')).toBe(false)
    expect(matchesStage({ ...three, gridSize: 20 }, 'predictive')).toBe(false)
    const one = withStage(1)
    expect(matchesStage(one, 'static')).toBe(true)
    expect(matchesStage({ ...one, childBoard: [...one.childBoard, 'PLAY'] }, 'static')).toBe(false)
    expect(matchesStage(DEFAULT_PREFERENCES, 'predictive')).toBe(false)
  })

  it('stores the stage per child as 0 to 4 and drops anything else', () => {
    expect(DEFAULT_PREFERENCES.stage).toBe(0)
    for (const stage of [0, 1, 2, 3, 4]) expect(normalisePreferences({ stage }).stage).toBe(stage)
    for (const stage of [5, -1, '2', null, 2.5]) expect(normalisePreferences({ stage }).stage).toBe(0)
  })
})

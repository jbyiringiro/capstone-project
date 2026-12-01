// Communication stages: four board set-ups that grow with the child. The teacher, therapist or
// parent chooses the stage; the app never moves a child on by itself. The stages follow the usual
// course of aided-language development, from one picture used to request or comment, through
// two-picture combinations and short sentences, to the whole board (Laubscher & Light, 2020;
// Rowland & Fried-Oken, 2010). A stage decides how many pictures are shown at once and which
// helpers are on. It never limits how long a message can be: the message bar takes any number of
// pictures at every stage after the first, and a child can be moved on as soon as the adult sees
// they are ready. At every stage the adult models on the same board, pointing to the pictures while
// talking (aided language input; O'Neill et al., 2018).
import { MAX_CHILD_BOARD } from '../child/child-boards.js'

// The first stage shows only a few large pictures, as the Autisme Rwanda teachers asked for
// children who need to focus (one or two per screen on a phone, up to four on a tablet).
export const FIRST_STAGE_PICTURES = 4

export const STAGE_IDS = Object.freeze([1, 2, 3, 4])

export const STAGES = Object.freeze([
  {
    id: 1, rw: 'Ishusho imwe', en: 'One picture at a time',
    child: 'Akanda ku ishusho imwe kugira ngo asabe cyangwa yerekane ikintu, ijambo rikavugwa ako kanya.',
    adult: 'Erekana ishusho uvuga ijambo ryayo mu gihe nyacyo: ku meza, mu mukino, ugiye mu bwiherero. Tangira n’amashusho make umwana akunda.',
    board: 'Uburyo bw’umwana: amashusho manini agera kuri 4, buri shusho ivugwa ikimara gukandwaho.',
    mode: null
  },
  {
    id: 2, rw: 'Amashusho abiri', en: 'Two-picture combinations',
    child: 'Ahuza amashusho abiri: igikorwa n’ikintu (kunywa + amazi), cyangwa umuntu n’igikorwa (mama + kuza).',
    adult: 'Erekana ubutumwa bw’amashusho abiri ku kibaho cye, hanyuma wongereho ijambo rimwe ku byo yavuze.',
    board: 'Ikibaho cyose gifite amashusho 6 manini ku rupapuro, amagambo akurikira nyuma y’igikorwa, n’interuro yuzuye. Amagambo afasha arafunze.',
    mode: 'static'
  },
  {
    id: 3, rw: 'Interuro ngufi', en: 'Short sentences',
    child: 'Akora interuro y’amashusho atatu cyangwa arenga (njye + gushaka + amazi), Vuga ikayivuga mu Kinyarwanda.',
    adult: 'Erekana interuro ndende gato kurusha ize, ukoresheje amagambo y’ingenzi (gushaka, oya, nanone, kurangiza, gufasha).',
    board: 'Amashusho 12 ku rupapuro, interuro yuzuye, amagambo akurikira, n’amagambo atatu afasha hejuru y’ikibaho.',
    mode: 'predictive'
  },
  {
    id: 4, rw: 'Ikibaho cyose', en: 'Whole board',
    child: 'Akoresha amagambo yose y’ikibaho mu byiciro byose, akavuga ibyo ashaka, ibyo yumva n’ibyo yabonye.',
    adult: 'Mufashe kuvuga ku bintu bitari aha ubu (ejo, mu rugo) no kubaza ibibazo. Ongeraho amagambo mashya y’ubuzima bwe.',
    board: 'Amashusho menshi uko ecran ibishoboye, amagambo afasha ashyira imbere ayo umwana akunze gukoresha.',
    mode: 'predictive'
  }
].map(Object.freeze))

export const stageById = id => STAGES.find(stage => stage.id === id) ?? null

// The per-child settings each stage sets (app/src/storage/board-preferences.js). Settings a stage
// does not name, such as photos, motion, the place or the child's own word lists, stay as the
// caregiver left them.
const COMBINING = { childMode: false, sectionTabs: true, section: 'all', sentenceSpeech: true, relatedWords: true, speakOnTap: true, showLabels: true, largeTiles: false }
const STAGE_SETTINGS = Object.freeze({
  2: Object.freeze({ ...COMBINING, gridSize: 6, personalSuggestions: false }),
  3: Object.freeze({ ...COMBINING, gridSize: 12, personalSuggestions: false }),
  4: Object.freeze({ ...COMBINING, gridSize: 'auto', personalSuggestions: true })
})

// The settings to save for `id`, worked out from this child's current ones. The first stage keeps
// the child-mode pictures the caregiver chose, up to FIRST_STAGE_PICTURES of them.
export function stageSettings(id, preferences) {
  if (!STAGE_IDS.includes(id)) throw new RangeError(`Unknown communication stage: ${id}`)
  if (id === 1) {
    const board = preferences.childBoard.slice(0, Math.min(FIRST_STAGE_PICTURES, MAX_CHILD_BOARD))
    const trimmed = board.length < preferences.childBoard.length
    return { stage: 1, childMode: true, speakOnTap: true, showLabels: true, childBoard: board, childPreset: trimmed ? 'custom' : preferences.childPreset }
  }
  return { stage: id, ...STAGE_SETTINGS[id] }
}

// True while the child's settings (and, from stage 2, the device's suggestion mode) still match
// their stage; false once a caregiver has changed one of them by hand, so the screen can say so.
export function matchesStage(preferences, mode) {
  const stage = stageById(preferences.stage)
  if (!stage) return false
  const expected = stageSettings(stage.id, preferences)
  const same = Object.entries(expected).every(([key, value]) =>
    Array.isArray(value) ? value.length === preferences[key].length && value.every((item, i) => item === preferences[key][i]) : preferences[key] === value)
  return same && (!stage.mode || stage.mode === mode)
}

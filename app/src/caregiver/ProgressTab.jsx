import { useEffect, useState } from 'react'
import { STAGES, matchesStage, stageById, stageSettings } from '../development/stages.js'
import { RECENT_DAYS, getProgress, nextStageSign } from '../development/progress.js'
import { SymbolArtwork } from '../shared/ui.jsx'
import { userError } from '../shared/errors-rw.js'
import { Heading } from './components.jsx'
import { useSerialTask } from './use-serial-task.js'
import './progress.css'

const percent = share => `${Math.round(share * 100)}%`
const oneDecimal = value => value.toLocaleString('rw-RW', { minimumFractionDigits: 1, maximumFractionDigits: 1 })
const day = iso => new Date(iso).toLocaleDateString('rw-RW', { day: 'numeric', month: 'short' })

function StageCard({ stage, current, adjusted, busy, onChoose }) {
  return <li className={`progress-stage ${current ? 'active' : ''}`} aria-current={current ? 'step' : undefined}>
    <div className="progress-stage-head"><span className="progress-stage-number">{stage.id}</span><div><b>{stage.rw}</b><small lang="en">{stage.en}</small></div></div>
    <dl>
      <dt>Umwana</dt><dd>{stage.child}</dd>
      <dt>Umurezi</dt><dd>{stage.adult}</dd>
      <dt>Ikibaho</dt><dd>{stage.board}</dd>
    </dl>
    {current
      ? <p className="progress-stage-current" role="status">{adjusted ? 'Intambwe y’ubu · wahinduye bimwe mu Ikibaho' : 'Intambwe y’ubu'}</p>
      : <button className="button-outline" disabled={busy} onClick={() => onChoose(stage)}>Hitamo intambwe ya {stage.id}</button>}
    {current && adjusted && <button className="button-outline" disabled={busy} onClick={() => onChoose(stage)}>Garura uko intambwe ya {stage.id} iteye</button>}
  </li>
}

// The child's communication stage and their own progress. The adult chooses the stage; the record
// below helps them see change over the weeks. No stage limits how long a message can be.
export default function ProgressTab({ byKey, activeProfile, mode, setMode, preferences, setPreferences, setError, setWorking }) {
  const [progress, setProgress] = useState(null), [status, setStatus] = useState('')
  const [busy, run] = useSerialTask(setError, setWorking)
  const profileId = activeProfile?.profile_id ?? 'demo'
  const realistic = preferences.realisticImages !== false
  const stage = stageById(preferences.stage)
  const adjusted = !!stage && !matchesStage(preferences, mode)

  useEffect(() => {
    let current = true
    setProgress(null)
    getProgress(profileId).then(value => { if (current) setProgress(value) }).catch(e => setError(userError(e)))
    return () => { current = false }
  }, [profileId])

  async function choose(next) {
    const result = await run(async () => {
      await setPreferences(stageSettings(next.id, preferences))
      if (next.mode && next.mode !== mode) await setMode(next.mode)
    })
    if (result === 'done') setStatus(`Intambwe ya ${next.id}, «${next.rw}», yabitswe kuri uyu mwirondoro. Gerageza ikibaho hamwe n’umwana.`)
  }

  const sign = stage && progress ? nextStageSign(stage.id, progress.recent) : null
  const weeks = progress?.weekly ?? []
  const widest = Math.max(1, ...weeks.map(week => week.pictures_per_message))
  return <>
    <Heading eyebrow={`Iterambere · ${activeProfile?.code ?? 'Igerageza'}`} title="Ikibaho gikura hamwe n’umwana.">Hitamo intambwe umwana agezeho. Buri ntambwe ihindura uko ikibaho kigaragara n’ibigifasha, ariko nta ntambwe igabanya uburebure bw’ubutumwa. Mwarimu, umuvuzi cyangwa umubyeyi ni we uhitamo igihe cyo kujya ku ntambwe ikurikira.</Heading>

    <section aria-labelledby="stages-title">
      <h2 id="stages-title" className="progress-section-title">Intambwe enye</h2>
      <ol className="progress-stages">{STAGES.map(item => <StageCard key={item.id} stage={item} current={stage?.id === item.id} adjusted={adjusted} busy={busy} onChoose={choose} />)}</ol>
      <p className="dash-save-note" role="status">{status || (stage ? 'Ushobora guhindura buri gice mu Ikibaho, mu Uburyo bw’umwana no mu Amagambo akurikira; intambwe ntikubuza.' : 'Nta ntambwe irahitwamo: ikibaho kiguma uko wagitunganyije.')} Amagambo afasha ni ay’iki gikoresho cyose, si ay’umwana umwe.</p>
    </section>

    <section aria-labelledby="progress-title" className="progress-record">
      <h2 id="progress-title" className="progress-section-title">Uko umwana avuga uko ibyumweru bihita</h2>
      {!progress ? <p role="status">Iterambere riri gupakira…</p> : !progress.total_messages ? <div className="dash-empty"><h2>Nta butumwa buravugwa.</h2><p>Iterambere rizagaragara umwana amaze kuvuga ubutumwa kuri iki gikoresho, haba ku kibaho cyose cyangwa mu buryo bw’umwana.</p></div> : <>
        <div className="progress-stats">
          <div><b>{progress.recent.messages}</b><small>Ubutumwa mu minsi {RECENT_DAYS} ishize</small></div>
          <div><b>{oneDecimal(progress.recent.pictures_per_message)}</b><small>Amashusho ku butumwa, ugereranyije</small></div>
          <div><b>{progress.recent.longest}</b><small>Ubutumwa burebure kurusha ubundi (amashusho)</small></div>
          <div><b>{progress.recent.different_words}</b><small>Amagambo atandukanye yakoreshejwe</small></div>
        </div>
        {sign && <div className="progress-sign" role="note"><b>Ikimenyetso cyo kuganiraho</b><p>{sign.words
          ? `Mu minsi ${RECENT_DAYS} ishize umwana yakoresheje amagambo ${sign.words} atandukanye. Mwarimu n’umubyeyi bashobora kuganira niba yajya ku ntambwe ya ${sign.stage}.`
          : `Mu minsi ${RECENT_DAYS} ishize, ${percent(sign.share)} by’ubutumwa bwe bufite amashusho ${sign.pictures} cyangwa arenga. Mwarimu n’umubyeyi bashobora kuganira niba yajya ku ntambwe ya ${sign.stage}.`}</p><small>Iki ni icyifuzo cyo kuganiraho gusa, si isuzuma.</small></div>}
        <div className="two">
          <div className="card">
            <h2>Amashusho ku butumwa, buri cyumweru<small>Umubare w’amashusho ubutumwa bwavuzwe bwari bufite, ugereranyije, ku cyumweru gitangira ku itariki yanditse.</small></h2>
            {weeks.map(week => <div className="bar" key={week.week_start}><span>{day(week.week_start)}</span><i style={{ width: `${week.pictures_per_message / widest * 100}%` }} /><b>{week.messages ? oneDecimal(week.pictures_per_message) : '–'}</b></div>)}
          </div>
          <div className="card">
            <h2>Amagambo mashya<small>Amagambo umwana yakoresheje bwa mbere mu minsi {RECENT_DAYS} ishize.</small></h2>
            {!progress.recent.new_words.length ? <p className="muted">Nta jambo rishya mu minsi {RECENT_DAYS} ishize. Erekana ijambo rishya mu bihe nyabyo, umwana akumva kandi akabona aho riri.</p>
              : <ul className="progress-new-words">{progress.recent.new_words.map(key => <li key={key}>{byKey[key] && <SymbolArtwork symbol={byKey[key]} realistic={realistic} />}<b>{byKey[key]?.label_rw ?? 'Ijambo ritazwi'}</b></li>)}</ul>}
          </div>
        </div>
        <div className="card progress-weekly">
          <h2>Ibyumweru {weeks.length} biheruka</h2>
          <div className="table-scroll"><table>
            <thead><tr><th>Icyumweru</th><th>Ubutumwa</th><th>Amashusho ku butumwa</th><th>Burebure kurusha ubundi</th><th>Amashusho 2+</th><th>Amashusho 3+</th><th>Amagambo atandukanye</th><th>Amagambo mashya</th></tr></thead>
            <tbody>{weeks.map(week => <tr key={week.week_start}><td>{day(week.week_start)}</td><td>{week.messages}</td><td>{week.messages ? oneDecimal(week.pictures_per_message) : '–'}</td><td>{week.longest || '–'}</td><td>{week.messages ? percent(week.two_or_more) : '–'}</td><td>{week.messages ? percent(week.three_or_more) : '–'}</td><td>{week.different_words}</td><td>{week.new_words.length}</td></tr>)}</tbody>
          </table></div>
          <p className="muted">Kuva ubutumwa bwa mbere ({day(progress.first_message)}): ubutumwa {progress.total_messages}, amagambo {progress.different_words} atandukanye, ubutumwa burebure bufite amashusho {progress.longest}.</p>
        </div>
      </>}
      <p className="dash-summary-note">Iyi mibare igereranya umwana n’uko yari ameze mbere gusa, ntigereranya abana. Si isuzuma ry’ururimi: mwarimu cyangwa umuvuzi ayisobanura ahereye ku byo abona. Ubutumwa umurezi yakoze yerekana umwana nabwo bubarwamo, kandi imikino ntibarwa. Byose biguma kuri iki gikoresho.</p>
    </section>
  </>
}

import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import axios from 'axios'
import { useAuth } from '../context/AuthContext.jsx'
import { useReference } from '../context/ReferenceContext.jsx'
import { authConfig } from '../lib/authConfig.js'
import { getErrorMessage, getErrorMessages } from '../lib/apiErrors.js'
import { ABILITY_KEYS, ABILITY_NAME, ABILITY_SHORT } from '../lib/abilities.js'
import { signed } from '../lib/format.js'

const API = import.meta.env.VITE_API_URL
const LOG_LENGTH = 8

const panel = 'rounded-lg border-2 border-stone-800 bg-white/70 p-4'
const smallButton =
  'rounded border-2 border-stone-500 bg-white px-2 py-0.5 text-xs font-semibold text-stone-800 hover:bg-amber-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-red-900 disabled:opacity-40 print:hidden'

function Stat({ label, value }) {
  return (
    <div className="rounded-md border-2 border-stone-800 py-2 text-center">
      <dt className="text-xs font-semibold uppercase tracking-wide text-stone-600">{label}</dt>
      <dd className="font-display text-2xl font-bold">{value}</dd>
    </div>
  )
}

export default function CharacterSheetPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { token, signOut } = useAuth()
  const { reference } = useReference()

  const [character, setCharacter] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [attempt, setAttempt] = useState(0)
  const [hpBusy, setHpBusy] = useState(false)
  const [actionError, setActionError] = useState(null)

  const [log, setLog] = useState([])
  const logId = useRef(0)
  const [notation, setNotation] = useState('')
  const [trayError, setTrayError] = useState(null)

  useEffect(() => {
    const controller = new AbortController()
    setLoading(true)
    setError(null)

    axios
      .get(`${API}/characters/${id}`, authConfig(token, { signal: controller.signal }))
      .then((res) => setCharacter(res.data))
      .catch((err) => {
        if (axios.isCancel(err)) return
        if (err.response?.status === 401) return signOut()
        setError({
          notFound: err.response?.status === 404 || err.response?.status === 400,
          message: getErrorMessage(err),
        })
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false)
      })

    return () => controller.abort()
  }, [id, token, signOut, attempt])

  const addToLog = (entry) =>
    setLog((current) => [{ id: logId.current++, ...entry }, ...current].slice(0, LOG_LENGTH))

  // A d20 check: roll a die in the browser and add the modifier
  const rollCheck = (label, modifier) => {
    const die = Math.floor(Math.random() * 20) + 1
    addToLog({
      label,
      detail: `d20 (${die}) ${signed(modifier)}`,
      total: die + modifier,
      note: die === 20 ? 'Natural 20!' : die === 1 ? 'Natural 1' : null,
    })
  }

  async function rollNotation(e) {
    e.preventDefault()
    setTrayError(null)
    try {
      const res = await axios.post(`${API}/rules/roll`, { notation: notation.trim() })
      const { rolls, modifier, total } = res.data
      addToLog({
        label: res.data.notation,
        detail: `[${rolls.join(', ')}]${modifier ? ` ${signed(modifier)}` : ''}`,
        total,
        note: null,
      })
    } catch (err) {
      setTrayError(getErrorMessages(err).join(' '))
    }
  }

  async function setHp(next) {
    setHpBusy(true)
    setActionError(null)
    try {
      const res = await axios.patch(`${API}/characters/${id}`, { currentHp: next }, authConfig(token))
      setCharacter(res.data)
    } catch (err) {
      if (err.response?.status === 401) return signOut()
      setActionError(getErrorMessage(err))
    } finally {
      setHpBusy(false)
    }
  }

  async function remove() {
    if (!window.confirm(`Delete ${character.name}? This can't be undone.`)) return
    try {
      await axios.delete(`${API}/characters/${id}`, authConfig(token))
      navigate('/characters')
    } catch (err) {
      if (err.response?.status === 401) return signOut()
      setActionError(getErrorMessage(err))
    }
  }

  if (loading) {
    return (
      <p role="status" className="py-16 text-center text-stone-700">
        Unrolling the scroll…
      </p>
    )
  }

  if (error) {
    return (
      <div role="alert" className="rounded-lg border-2 border-red-800 bg-red-50 p-8 text-center">
        <p className="font-display text-lg font-semibold text-red-900">
          {error.notFound ? 'Character not found' : 'Something went wrong'}
        </p>
        <p className="mt-1 text-sm text-red-900">{error.notFound ? 'It may have been deleted.' : error.message}</p>
        <div className="mt-4 flex justify-center gap-4">
          {!error.notFound && (
            <button
              type="button"
              onClick={() => setAttempt((n) => n + 1)}
              className="rounded-md bg-red-900 px-4 py-2 text-sm font-semibold text-amber-50 hover:bg-red-800 focus:outline-none focus-visible:ring-2 focus-visible:ring-red-900 focus-visible:ring-offset-2"
            >
              Try again
            </button>
          )}
          <Link to="/characters" className="self-center text-sm font-semibold text-red-900 underline underline-offset-2">
            Back to my characters
          </Link>
        </div>
      </div>
    )
  }

  const { derived } = character
  const race = reference.races.find((r) => r.key === character.race)
  const characterClass = reference.classes.find((c) => c.key === character.characterClass)
  const alignment = reference.alignments.find((a) => a.key === character.alignment)
  const hpPercent = Math.round((character.currentHp / derived.maxHp) * 100)

  return (
    <article className="space-y-6">
      <header className="flex flex-wrap items-start justify-between gap-4 border-b-4 border-double border-stone-800 pb-4">
        <div>
          <h1 className="text-4xl font-bold">{character.name}</h1>
          <p className="mt-1 text-lg text-stone-700">
            Level {character.level} {race?.name} {characterClass?.name}
            {alignment ? ` · ${alignment.name}` : ''}
            {character.background ? ` · ${character.background}` : ''}
          </p>
        </div>
        <div className="flex flex-wrap gap-2 print:hidden">
          <button
            type="button"
            onClick={() => window.print()}
            className="rounded-md border-2 border-stone-900 px-3 py-1.5 text-sm font-semibold hover:bg-stone-900 hover:text-amber-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-red-900 focus-visible:ring-offset-2"
          >
            Print / save as PDF
          </button>
          <Link
            to={`/characters/${character.id}/edit`}
            className="rounded-md bg-stone-900 px-3 py-1.5 text-sm font-semibold text-amber-50 hover:bg-stone-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-stone-900 focus-visible:ring-offset-2"
          >
            Edit
          </Link>
          <button
            type="button"
            onClick={remove}
            className="rounded-md border-2 border-red-900 px-3 py-1.5 text-sm font-semibold text-red-900 hover:bg-red-900 hover:text-amber-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-red-900 focus-visible:ring-offset-2"
          >
            Delete
          </button>
        </div>
      </header>

      {actionError && (
        <p role="alert" className="rounded-lg border-2 border-red-800 bg-red-50 p-3 text-sm text-red-900 print:hidden">
          {actionError}
        </p>
      )}

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Left: abilities and saving throws */}
        <div className="space-y-6">
          <section aria-labelledby="abilities-heading" className={panel}>
            <h2 id="abilities-heading" className="mb-3 text-lg font-bold">Abilities</h2>
            <div className="grid grid-cols-3 gap-3">
              {ABILITY_KEYS.map((key) => (
                <div key={key} className="rounded-md border-2 border-stone-800 bg-white p-2 text-center">
                  <p className="text-xs font-semibold uppercase tracking-wide text-stone-600">{ABILITY_SHORT[key]}</p>
                  <p className="font-display text-3xl font-bold leading-tight" aria-label={`${ABILITY_NAME[key]} modifier`}>
                    {signed(derived.modifiers[key])}
                  </p>
                  <p className="text-sm text-stone-600" aria-label={`${ABILITY_NAME[key]} score`}>
                    {derived.finalScores[key]}
                  </p>
                  <button
                    type="button"
                    className={`${smallButton} mt-1`}
                    aria-label={`Roll ${ABILITY_NAME[key]} check`}
                    onClick={() => rollCheck(`${ABILITY_NAME[key]} check`, derived.modifiers[key])}
                  >
                    Roll
                  </button>
                </div>
              ))}
            </div>
          </section>

          <section aria-labelledby="saves-heading" className={panel}>
            <h2 id="saves-heading" className="mb-3 text-lg font-bold">Saving throws</h2>
            <ul className="space-y-1.5 text-sm">
              {derived.savingThrows.map((save) => (
                <li key={save.ability} className="flex items-center gap-2">
                  <span aria-label={save.proficient ? 'Proficient' : 'Not proficient'} className="w-4 text-red-900">
                    {save.proficient ? '●' : '○'}
                  </span>
                  <span className="w-8 font-bold">{signed(save.modifier)}</span>
                  <span>{ABILITY_NAME[save.ability]}</span>
                  <button
                    type="button"
                    className={`${smallButton} ml-auto`}
                    aria-label={`Roll ${ABILITY_NAME[save.ability]} saving throw`}
                    onClick={() => rollCheck(`${ABILITY_NAME[save.ability]} save`, save.modifier)}
                  >
                    Roll
                  </button>
                </li>
              ))}
            </ul>
          </section>
        </div>

        {/* Middle: combat */}
        <div className="space-y-6">
          <section aria-labelledby="combat-heading" className={panel}>
            <h2 id="combat-heading" className="mb-3 text-lg font-bold">Combat</h2>
            <dl className="grid grid-cols-3 gap-3">
              <Stat label="Armor class" value={derived.armorClass} />
              <Stat label="Initiative" value={signed(derived.initiative)} />
              <Stat label="Speed" value={`${derived.speed} ft`} />
              <Stat label="Proficiency" value={signed(derived.proficiencyBonus)} />
              <Stat label="Passive Perc." value={derived.passivePerception} />
              <Stat label="Hit die" value={`d${derived.hitDie}`} />
            </dl>
          </section>

          <section aria-labelledby="hp-heading" className={panel}>
            <h2 id="hp-heading" className="mb-3 text-lg font-bold">Hit points</h2>
            <p className="text-center font-display text-5xl font-bold" aria-live="polite">
              {character.currentHp}
              <span className="text-2xl text-stone-500"> / {derived.maxHp}</span>
            </p>
            <div
              className="mt-3 h-3 overflow-hidden rounded-full border-2 border-stone-800 bg-white"
              role="progressbar"
              aria-label="Hit points"
              aria-valuemin={0}
              aria-valuemax={derived.maxHp}
              aria-valuenow={character.currentHp}
            >
              <div
                className={`h-full transition-all ${hpPercent > 50 ? 'bg-green-700' : hpPercent > 25 ? 'bg-amber-500' : 'bg-red-700'}`}
                style={{ width: `${hpPercent}%` }}
              />
            </div>
            <div className="mt-4 flex flex-wrap justify-center gap-2 print:hidden">
              {[-5, -1, 1, 5].map((delta) => (
                <button
                  key={delta}
                  type="button"
                  disabled={hpBusy}
                  className={smallButton}
                  aria-label={delta < 0 ? `Take ${-delta} damage` : `Heal ${delta}`}
                  onClick={() => setHp(character.currentHp + delta)}
                >
                  {delta > 0 ? `+${delta}` : `\u2212${-delta}`}
                </button>
              ))}
              <button
                type="button"
                disabled={hpBusy || character.currentHp === derived.maxHp}
                className={smallButton}
                onClick={() => setHp(derived.maxHp)}
              >
                Full heal
              </button>
            </div>
          </section>

          {character.notes && (
            <section aria-labelledby="notes-heading" className={panel}>
              <h2 id="notes-heading" className="mb-2 text-lg font-bold">Notes</h2>
              <p className="whitespace-pre-wrap text-sm text-stone-800">{character.notes}</p>
            </section>
          )}
        </div>

        {/* Right: skills */}
        <section aria-labelledby="skills-heading" className={panel}>
          <h2 id="skills-heading" className="mb-3 text-lg font-bold">Skills</h2>
          <ul className="space-y-1.5 text-sm">
            {derived.skills.map((skill) => (
              <li key={skill.key} className="flex items-center gap-2">
                <span aria-label={skill.proficient ? 'Proficient' : 'Not proficient'} className="w-4 text-red-900">
                  {skill.proficient ? '●' : '○'}
                </span>
                <span className="w-8 font-bold">{signed(skill.modifier)}</span>
                <span>
                  {skill.name} <span className="text-xs text-stone-500">({ABILITY_SHORT[skill.ability]})</span>
                </span>
                <button
                  type="button"
                  className={`${smallButton} ml-auto`}
                  aria-label={`Roll ${skill.name}`}
                  onClick={() => rollCheck(skill.name, skill.modifier)}
                >
                  Roll
                </button>
              </li>
            ))}
          </ul>
        </section>
      </div>

      {/* Dice: not printed */}
      <section aria-labelledby="dice-heading" className={`${panel} print:hidden`}>
        <h2 id="dice-heading" className="mb-3 text-lg font-bold">Dice tray</h2>
        <form onSubmit={rollNotation} className="flex flex-wrap items-end gap-3">
          <div>
            <label htmlFor="notation" className="mb-1 block text-sm font-semibold">Roll any dice</label>
            <input
              id="notation"
              value={notation}
              onChange={(e) => setNotation(e.target.value)}
              placeholder="2d6+3"
              className="w-40 rounded-md border-2 border-stone-400 bg-white px-3 py-2 focus:border-stone-800 focus:outline-none focus:ring-2 focus:ring-stone-800/20"
            />
          </div>
          <button
            type="submit"
            className="rounded-md bg-red-900 px-4 py-2 text-sm font-semibold text-amber-50 hover:bg-red-800 focus:outline-none focus-visible:ring-2 focus-visible:ring-red-900 focus-visible:ring-offset-2"
          >
            Roll
          </button>
        </form>
        {trayError && <p role="alert" className="mt-2 text-sm text-red-800">{trayError}</p>}

        <ol aria-label="Roll history" className="mt-4 space-y-1 text-sm">
          {log.length === 0 && <li className="text-stone-600">Click any Roll button, or type some dice above.</li>}
          {log.map((entry) => (
            <li key={entry.id} className="flex flex-wrap items-baseline gap-x-3">
              <span className="font-semibold">{entry.label}</span>
              <span className="text-stone-600">{entry.detail}</span>
              <span className="font-display text-xl font-bold">= {entry.total}</span>
              {entry.note && (
                <span className={`font-semibold ${entry.note.includes('20') ? 'text-green-800' : 'text-red-800'}`}>
                  {entry.note}
                </span>
              )}
            </li>
          ))}
        </ol>
      </section>
    </article>
  )
}

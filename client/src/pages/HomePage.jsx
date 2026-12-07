import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import axios from 'axios'
import { useAuth } from '../context/AuthContext.jsx'
import { useReference } from '../context/ReferenceContext.jsx'
import { authConfig } from '../lib/authConfig.js'
import { getErrorMessages } from '../lib/apiErrors.js'
import { ABILITY_KEYS, ABILITY_SHORT } from '../lib/abilities.js'
import { formFromCharacter, toPayload } from '../components/CharacterForm.jsx'

const API = import.meta.env.VITE_API_URL

const FEATURES = [
  { title: 'Rules built in', text: 'Point buy, standard array and 4d6 rolls are checked against the 5e rules, so every saved hero is legal.' },
  { title: 'A sheet that does the maths', text: 'Modifiers, saving throws, skills, hit points and armour class are worked out for you at any level.' },
  { title: 'Roll, track, print', text: 'Roll checks right from the sheet, track hit points through a fight and print it for the table.' },
]

export default function HomePage() {
  const { isAuthenticated, token } = useAuth()
  const { reference } = useReference()
  const navigate = useNavigate()
  const [hero, setHero] = useState(null)
  const [rolling, setRolling] = useState(false)
  const [saving, setSaving] = useState(false)
  const [errors, setErrors] = useState([])

  const nameOf = (list, key) => list?.find((item) => item.key === key)?.name ?? key

  async function rollHero() {
    setRolling(true)
    setErrors([])
    try {
      const res = await axios.get(`${API}/rules/random-character`)
      setHero(res.data)
    } catch (err) {
      setErrors(getErrorMessages(err))
    } finally {
      setRolling(false)
    }
  }

  async function saveHero() {
    setSaving(true)
    setErrors([])
    try {
      const res = await axios.post(`${API}/characters`, toPayload(formFromCharacter(hero)), authConfig(token))
      navigate(`/characters/${res.data.id}`)
    } catch (err) {
      setErrors(getErrorMessages(err))
      setSaving(false)
    }
  }

  return (
    <div className="space-y-14">
      <section className="py-6 text-center sm:py-10">
        <p className="text-sm font-semibold uppercase tracking-widest text-red-900">Dungeons &amp; Dragons 5e</p>
        <h1 className="mt-2 text-4xl font-bold sm:text-6xl">Forge your next hero</h1>
        <p className="mx-auto mt-4 max-w-2xl text-lg text-stone-700">
          Build a character step by step, or roll one up in a heartbeat. Save it, play it, print it.
        </p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <button
            type="button"
            onClick={rollHero}
            disabled={rolling}
            className="rounded-md bg-red-900 px-6 py-3 font-display text-lg font-bold text-amber-50 shadow transition hover:bg-red-800 focus:outline-none focus-visible:ring-2 focus-visible:ring-red-900 focus-visible:ring-offset-2 disabled:opacity-60"
          >
            {rolling ? 'Rolling…' : hero ? 'Roll another hero' : 'Roll a random hero'}
          </button>
          <Link
            to={isAuthenticated ? '/characters/new' : '/register'}
            className="rounded-md border-2 border-stone-900 px-6 py-3 font-display text-lg font-bold text-stone-900 transition hover:bg-stone-900 hover:text-amber-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-red-900 focus-visible:ring-offset-2"
          >
            {isAuthenticated ? 'Build one yourself' : 'Create an account'}
          </Link>
        </div>
      </section>

      {errors.length > 0 && (
        <div role="alert" className="mx-auto max-w-xl rounded-lg border-2 border-red-800 bg-red-50 p-4 text-sm text-red-900">
          {errors.map((message) => (
            <p key={message}>{message}</p>
          ))}
        </div>
      )}

      {hero && (
        <section
          aria-label="Your random hero"
          className="mx-auto max-w-2xl rounded-lg border-2 border-stone-800 bg-white/70 p-6 shadow-md"
        >
          <h2 className="text-3xl font-bold">{hero.name}</h2>
          <p className="mt-1 text-stone-700">
            {nameOf(reference?.races, hero.race)} {nameOf(reference?.classes, hero.characterClass)}
            {hero.background ? ` · ${hero.background}` : ''}
            {hero.alignment ? ` · ${nameOf(reference?.alignments, hero.alignment)}` : ''}
          </p>

          <dl className="mt-5 grid grid-cols-3 gap-3 sm:grid-cols-6">
            {ABILITY_KEYS.map((key) => (
              <div key={key} className="rounded-md border-2 border-stone-800 py-2 text-center">
                <dt className="text-xs font-semibold uppercase tracking-wide text-stone-600">{ABILITY_SHORT[key]}</dt>
                <dd className="font-display text-2xl font-bold">{hero.abilities[key]}</dd>
              </div>
            ))}
          </dl>

          <p className="mt-4 text-sm text-stone-700">
            <span className="font-semibold">Skills:</span>{' '}
            {hero.skills.map((key) => nameOf(reference?.skills, key)).join(', ')}
          </p>

          <div className="mt-6">
            {isAuthenticated ? (
              <button
                type="button"
                onClick={saveHero}
                disabled={saving}
                className="rounded-md bg-stone-900 px-5 py-2.5 text-sm font-semibold text-amber-50 hover:bg-stone-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-stone-900 focus-visible:ring-offset-2 disabled:opacity-60"
              >
                {saving ? 'Saving…' : 'Save this hero'}
              </button>
            ) : (
              <p className="text-sm text-stone-700">
                <Link to="/register" className="font-semibold text-red-900 underline underline-offset-2">Create a free account</Link>{' '}
                to save this hero, see their full sheet and print it.
              </p>
            )}
          </div>
        </section>
      )}

      <section aria-label="Features" className="grid gap-5 sm:grid-cols-3">
        {FEATURES.map((f) => (
          <div key={f.title} className="rounded-lg border-2 border-stone-300 bg-white/50 p-5">
            <h2 className="text-lg font-bold">{f.title}</h2>
            <p className="mt-2 text-sm text-stone-700">{f.text}</p>
          </div>
        ))}
      </section>
    </div>
  )
}

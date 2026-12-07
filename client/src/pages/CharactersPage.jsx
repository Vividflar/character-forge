import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import axios from 'axios'
import CharacterCard from '../components/CharacterCard.jsx'
import { formFromCharacter, toPayload } from '../components/CharacterForm.jsx'
import { useAuth } from '../context/AuthContext.jsx'
import { authConfig } from '../lib/authConfig.js'
import { getErrorMessage } from '../lib/apiErrors.js'

const API = import.meta.env.VITE_API_URL

export default function CharactersPage() {
  const { token, signOut } = useAuth()
  const navigate = useNavigate()
  const [characters, setCharacters] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [attempt, setAttempt] = useState(0)
  const [quickBusy, setQuickBusy] = useState(false)
  const [quickError, setQuickError] = useState(null)

  useEffect(() => {
    const controller = new AbortController()
    setLoading(true)
    setError(null)

    axios
      .get(`${API}/characters`, authConfig(token, { signal: controller.signal }))
      .then((res) => setCharacters(res.data))
      .catch((err) => {
        if (axios.isCancel(err)) return
        if (err.response?.status === 401) return signOut()
        setError(getErrorMessage(err))
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false)
      })

    return () => controller.abort()
  }, [token, signOut, attempt])

  // One click: roll a random hero and save it straight away
  async function quickHero() {
    setQuickBusy(true)
    setQuickError(null)
    try {
      const draft = await axios.get(`${API}/rules/random-character`)
      const saved = await axios.post(`${API}/characters`, toPayload(formFromCharacter(draft.data)), authConfig(token))
      navigate(`/characters/${saved.data.id}`)
    } catch (err) {
      if (err.response?.status === 401) return signOut()
      setQuickError(getErrorMessage(err))
      setQuickBusy(false)
    }
  }

  return (
    <div>
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold sm:text-4xl">My characters</h1>
          <p className="mt-2 text-stone-700">Every hero you&apos;ve forged, newest changes first.</p>
        </div>
        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            onClick={quickHero}
            disabled={quickBusy}
            className="rounded-md border-2 border-stone-900 px-4 py-2 text-sm font-semibold hover:bg-stone-900 hover:text-amber-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-red-900 focus-visible:ring-offset-2 disabled:opacity-60"
          >
            {quickBusy ? 'Rolling…' : 'Quick random hero'}
          </button>
          <Link
            to="/characters/new"
            className="rounded-md bg-red-900 px-4 py-2 text-sm font-semibold text-amber-50 hover:bg-red-800 focus:outline-none focus-visible:ring-2 focus-visible:ring-red-900 focus-visible:ring-offset-2"
          >
            New character
          </Link>
        </div>
      </div>

      {quickError && (
        <p role="alert" className="mb-6 rounded-lg border-2 border-red-800 bg-red-50 p-3 text-sm text-red-900">
          {quickError}
        </p>
      )}

      {loading && (
        <div role="status" aria-live="polite">
          <span className="sr-only">Loading your characters…</span>
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3" aria-hidden="true">
            {[0, 1, 2].map((n) => (
              <div key={n} className="h-36 animate-pulse rounded-lg border-2 border-stone-300 bg-stone-200/60" />
            ))}
          </div>
        </div>
      )}

      {!loading && error && (
        <div role="alert" className="rounded-lg border-2 border-red-800 bg-red-50 p-8 text-center">
          <p className="font-display text-lg font-semibold text-red-900">Something went wrong</p>
          <p className="mt-1 text-sm text-red-900">{error}</p>
          <button
            type="button"
            onClick={() => setAttempt((n) => n + 1)}
            className="mt-4 rounded-md bg-red-900 px-4 py-2 text-sm font-semibold text-amber-50 hover:bg-red-800 focus:outline-none focus-visible:ring-2 focus-visible:ring-red-900 focus-visible:ring-offset-2"
          >
            Try again
          </button>
        </div>
      )}

      {!loading && !error && characters.length === 0 && (
        <div className="rounded-lg border-2 border-dashed border-stone-400 p-12 text-center">
          <p className="font-display text-xl font-bold">No heroes yet</p>
          <p className="mt-1 text-sm text-stone-700">Build one from scratch, or let the dice decide.</p>
        </div>
      )}

      {!loading && !error && characters.length > 0 && (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {characters.map((c) => (
            <CharacterCard key={c.id} character={c} />
          ))}
        </div>
      )}
    </div>
  )
}

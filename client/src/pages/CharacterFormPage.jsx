import { useEffect, useState } from 'react'
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom'
import axios from 'axios'
import CharacterForm, { emptyForm, formFromCharacter } from '../components/CharacterForm.jsx'
import { useAuth } from '../context/AuthContext.jsx'
import { useReference } from '../context/ReferenceContext.jsx'
import { authConfig } from '../lib/authConfig.js'
import { getErrorMessage, getErrorMessages } from '../lib/apiErrors.js'

const API = import.meta.env.VITE_API_URL

// Creates a new character (/characters/new) or edits an existing one (/characters/:id/edit)
export default function CharacterFormPage() {
  const { id } = useParams()
  const isEdit = Boolean(id)
  const navigate = useNavigate()
  const location = useLocation()
  const { token, signOut } = useAuth()
  const { reference } = useReference()

  const [existing, setExisting] = useState(null)
  const [loading, setLoading] = useState(isEdit)
  const [loadError, setLoadError] = useState(null)
  const [submitting, setSubmitting] = useState(false)
  const [serverErrors, setServerErrors] = useState([])

  useEffect(() => {
    if (!isEdit) return
    const controller = new AbortController()

    axios
      .get(`${API}/characters/${id}`, authConfig(token, { signal: controller.signal }))
      .then((res) => setExisting(res.data))
      .catch((err) => {
        if (axios.isCancel(err)) return
        if (err.response?.status === 401) return signOut()
        setLoadError(err.response?.status === 404 ? 'We couldn\u2019t find that character.' : getErrorMessage(err))
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false)
      })

    return () => controller.abort()
  }, [id, isEdit, token, signOut])

  async function handleSubmit(payload) {
    setSubmitting(true)
    setServerErrors([])
    try {
      const res = isEdit
        ? await axios.patch(`${API}/characters/${id}`, payload, authConfig(token))
        : await axios.post(`${API}/characters`, payload, authConfig(token))
      navigate(`/characters/${res.data.id}`)
    } catch (err) {
      if (err.response?.status === 401) return signOut()
      setServerErrors(getErrorMessages(err))
      setSubmitting(false)
    }
  }

  if (loading) {
    return (
      <p role="status" className="py-16 text-center text-stone-700">
        Unrolling the scroll…
      </p>
    )
  }

  if (loadError) {
    return (
      <div role="alert" className="rounded-lg border-2 border-red-800 bg-red-50 p-8 text-center">
        <p className="font-display text-lg font-semibold text-red-900">{loadError}</p>
        <Link to="/characters" className="mt-3 inline-block text-sm font-semibold text-red-900 underline underline-offset-2">
          Back to my characters
        </Link>
      </div>
    )
  }

  // A random hero from the home page can be passed along to start the form pre-filled
  const draft = location.state?.draft
  const initial = isEdit ? formFromCharacter(existing) : draft ? formFromCharacter(draft) : emptyForm(reference)

  return (
    <div className="mx-auto max-w-3xl">
      <h1 className="mb-6 text-3xl font-bold sm:text-4xl">{isEdit ? `Edit ${existing.name}` : 'New character'}</h1>
      <CharacterForm
        initial={initial}
        onSubmit={handleSubmit}
        submitLabel={isEdit ? 'Save changes' : 'Create character'}
        submitting={submitting}
        serverErrors={serverErrors}
        canRandomize={!isEdit}
      />
    </div>
  )
}

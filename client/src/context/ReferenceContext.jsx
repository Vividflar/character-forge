import { createContext, useContext, useEffect, useState } from 'react'
import axios from 'axios'

// The game data (races, classes, skills...) is fetched from the API once and shared,
// so the rules are defined in exactly one place: the backend.
const ReferenceContext = createContext(null)

export function ReferenceProvider({ children }) {
  const [state, setState] = useState({ status: 'loading', reference: null })
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    const controller = new AbortController()
    axios
      .get(`${import.meta.env.VITE_API_URL}/rules/reference`, { signal: controller.signal })
      .then((res) => setState({ status: 'ready', reference: res.data }))
      .catch((err) => {
        if (!axios.isCancel(err)) setState({ status: 'error', reference: null })
      })
    return () => controller.abort()
  }, [attempt])

  const retry = () => {
    setState({ status: 'loading', reference: null })
    setAttempt((n) => n + 1)
  }

  return <ReferenceContext.Provider value={{ ...state, retry }}>{children}</ReferenceContext.Provider>
}

export function useReference() {
  const ctx = useContext(ReferenceContext)
  if (!ctx) throw new Error('useReference must be used inside <ReferenceProvider>')
  return ctx
}

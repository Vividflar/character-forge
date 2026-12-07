import { useReference } from '../context/ReferenceContext.jsx'

// Shows a loading or error state until the game data has arrived, then renders its children.
export default function RequireReference({ children }) {
  const { status, retry } = useReference()

  if (status === 'loading') {
    return (
      <p role="status" className="py-16 text-center text-stone-700">
        Consulting the rulebooks…
      </p>
    )
  }

  if (status === 'error') {
    return (
      <div role="alert" className="mx-auto max-w-md rounded-lg border-2 border-red-800 bg-red-50 p-8 text-center">
        <p className="font-display text-lg font-semibold text-red-900">The rulebooks are out of reach</p>
        <p className="mt-1 text-sm text-red-900">
          We couldn&apos;t load the game data. Check that the API is running and try again.
        </p>
        <button
          type="button"
          onClick={retry}
          className="mt-4 rounded-md bg-red-900 px-4 py-2 text-sm font-semibold text-amber-50 hover:bg-red-800 focus:outline-none focus-visible:ring-2 focus-visible:ring-red-900 focus-visible:ring-offset-2"
        >
          Try again
        </button>
      </div>
    )
  }

  return children
}

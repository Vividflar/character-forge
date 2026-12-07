import { Link } from 'react-router-dom'

export default function NotFound() {
  return (
    <div className="py-16 text-center">
      <h1 className="text-3xl font-bold">Lost in the dungeon</h1>
      <p className="mt-2 text-stone-700">That page doesn&apos;t exist.</p>
      <Link
        to="/"
        className="mt-6 inline-block rounded-md bg-red-900 px-4 py-2 text-sm font-semibold text-amber-50 hover:bg-red-800 focus:outline-none focus-visible:ring-2 focus-visible:ring-red-900 focus-visible:ring-offset-2"
      >
        Back to the tavern
      </Link>
    </div>
  )
}

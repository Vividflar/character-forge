import { Link, NavLink } from 'react-router-dom'
import { useAuth } from '../context/AuthContext.jsx'

const linkClass = ({ isActive }) =>
  `rounded px-2 py-1 text-sm font-medium focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 ${
    isActive ? 'text-amber-300 underline underline-offset-4' : 'text-stone-200 hover:text-amber-200'
  }`

export default function Navbar() {
  const { user, isAuthenticated, signOut } = useAuth()

  return (
    <header className="border-b-4 border-red-900 bg-stone-900 print:hidden">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-x-6 gap-y-2 px-4 py-3 sm:px-6">
        <Link
          to="/"
          className="flex items-center gap-2 rounded font-display text-xl font-bold text-amber-300 focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
        >
          <svg
            xmlns="http://www.w3.org/2000/svg"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinejoin="round"
            className="h-6 w-6"
            aria-hidden="true"
          >
            <path d="M12 2 3 7v10l9 5 9-5V7l-9-5Z" />
            <path d="m3 7 9 5 9-5M12 12v10" />
          </svg>
          Character Forge
        </Link>

        <nav aria-label="Main" className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <NavLink to="/" end className={linkClass}>
            Home
          </NavLink>
          {isAuthenticated && (
            <>
              <NavLink to="/characters" end className={linkClass}>
                My characters
              </NavLink>
              <NavLink to="/characters/new" className={linkClass}>
                New character
              </NavLink>
            </>
          )}

          <span className="mx-2 hidden h-5 w-px bg-stone-600 sm:inline-block" aria-hidden="true" />

          {isAuthenticated ? (
            <>
              {user && <span className="text-sm text-stone-300">Hi, {user.name}</span>}
              <button
                type="button"
                onClick={signOut}
                className="rounded px-2 py-1 text-sm font-medium text-stone-200 hover:text-amber-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
              >
                Log out
              </button>
            </>
          ) : (
            <>
              <NavLink to="/login" className={linkClass}>
                Log in
              </NavLink>
              <Link
                to="/register"
                className="rounded-md bg-red-800 px-3 py-1.5 text-sm font-semibold text-amber-50 hover:bg-red-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 focus-visible:ring-offset-2 focus-visible:ring-offset-stone-900"
              >
                Register
              </Link>
            </>
          )}
        </nav>
      </div>
    </header>
  )
}

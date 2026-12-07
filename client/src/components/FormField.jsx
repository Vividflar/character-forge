// A labelled input (or select, textarea) with an optional hint and error message.
export default function FormField({ label, name, error, hint, as = 'input', children, ...props }) {
  const Control = as
  const describedBy = [hint && `${name}-hint`, error && `${name}-error`].filter(Boolean).join(' ')

  return (
    <div>
      <label htmlFor={name} className="mb-1 block text-sm font-semibold text-stone-800">
        {label}
      </label>
      <Control
        id={name}
        name={name}
        aria-invalid={error ? 'true' : undefined}
        aria-describedby={describedBy || undefined}
        className={`w-full rounded-md border-2 bg-white px-3 py-2 text-stone-900 placeholder:text-stone-400 focus:outline-none focus:ring-2 ${
          error
            ? 'border-red-700 focus:ring-red-700/30'
            : 'border-stone-400 focus:border-stone-800 focus:ring-stone-800/20'
        }`}
        {...props}
      >
        {children}
      </Control>
      {hint && !error && (
        <p id={`${name}-hint`} className="mt-1 text-xs text-stone-600">
          {hint}
        </p>
      )}
      {error && (
        <p id={`${name}-error`} className="mt-1 text-sm text-red-800">
          {error}
        </p>
      )}
    </div>
  )
}

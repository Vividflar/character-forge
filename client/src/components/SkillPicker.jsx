import { ABILITY_SHORT } from '../lib/abilities.js'

// Checkboxes for the class's skill list, capped at the number the class gets.
export default function SkillPicker({ characterClass, skills, selected, onChange, error }) {
  const { count, options } = characterClass.skillChoices
  const atLimit = selected.length >= count

  const toggle = (key) =>
    onChange(selected.includes(key) ? selected.filter((k) => k !== key) : [...selected, key])

  return (
    <fieldset className="min-w-0">
      <legend className="mb-1 block text-sm font-semibold text-stone-800">
        Skill proficiencies
        <span className="ml-2 font-normal text-stone-600" aria-live="polite">
          choose {count} ({selected.length} chosen)
        </span>
      </legend>
      <div className="grid gap-2 sm:grid-cols-2">
        {options.map((key) => {
          const skill = skills.find((s) => s.key === key)
          const checked = selected.includes(key)
          return (
            <label
              key={key}
              className={`flex cursor-pointer items-center gap-2 rounded-md border-2 px-3 py-2 text-sm ${
                checked ? 'border-stone-800 bg-amber-100' : 'border-stone-300 bg-white'
              } ${!checked && atLimit ? 'cursor-not-allowed opacity-50' : ''}`}
            >
              <input
                type="checkbox"
                checked={checked}
                disabled={!checked && atLimit}
                onChange={() => toggle(key)}
                className="h-4 w-4 accent-red-900"
              />
              <span>{skill.name}</span>
              <span className="ml-auto text-xs text-stone-500">{ABILITY_SHORT[skill.ability]}</span>
            </label>
          )
        })}
      </div>
      {error && <p className="mt-1 text-sm text-red-800">{error}</p>}
    </fieldset>
  )
}

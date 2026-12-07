import { Link } from 'react-router-dom'
import { useReference } from '../context/ReferenceContext.jsx'

export default function CharacterCard({ character }) {
  const { reference } = useReference()
  const race = reference.races.find((r) => r.key === character.race)
  const characterClass = reference.classes.find((c) => c.key === character.characterClass)
  const { derived } = character

  return (
    <Link
      to={`/characters/${character.id}`}
      className="group block rounded-lg border-2 border-stone-800 bg-white/70 p-5 shadow-sm transition hover:-translate-y-0.5 hover:bg-white hover:shadow-md focus:outline-none focus-visible:ring-2 focus-visible:ring-red-900 focus-visible:ring-offset-2"
    >
      <h3 className="font-display text-xl font-bold text-stone-900 group-hover:underline">
        {character.name}
      </h3>
      <p className="mt-1 text-sm text-stone-700">
        Level {character.level} {race?.name ?? character.race} {characterClass?.name ?? character.characterClass}
      </p>
      <dl className="mt-4 flex gap-6 text-sm">
        <div>
          <dt className="text-xs font-semibold uppercase tracking-wide text-stone-500">HP</dt>
          <dd className="font-display text-lg font-bold">
            {character.currentHp}/{derived.maxHp}
          </dd>
        </div>
        <div>
          <dt className="text-xs font-semibold uppercase tracking-wide text-stone-500">AC</dt>
          <dd className="font-display text-lg font-bold">{derived.armorClass}</dd>
        </div>
        <div>
          <dt className="text-xs font-semibold uppercase tracking-wide text-stone-500">Speed</dt>
          <dd className="font-display text-lg font-bold">{derived.speed} ft</dd>
        </div>
      </dl>
    </Link>
  )
}

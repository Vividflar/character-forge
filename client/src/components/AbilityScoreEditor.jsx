import { useState } from 'react'
import axios from 'axios'
import { useReference } from '../context/ReferenceContext.jsx'
import { ABILITY_KEYS, ABILITY_NAME, ABILITY_SHORT, assignInOrder, modifierFor } from '../lib/abilities.js'
import { getErrorMessage } from '../lib/apiErrors.js'
import { signed } from '../lib/format.js'

const METHODS = [
  { value: 'STANDARD_ARRAY', label: 'Standard array', help: 'Assign 15, 14, 13, 12, 10 and 8 as you like.' },
  { value: 'POINT_BUY', label: 'Point buy', help: 'Spend up to 27 points. Every score starts at 8.' },
  { value: 'ROLLED', label: 'Roll the dice', help: 'Roll 4d6 six times, dropping the lowest die each time.' },
]

// Sets the six base ability scores in one of three ways. `scores` are the base
// scores (before racial bonuses); the table shows what the race adds on top.
export default function AbilityScoreEditor({ method, onMethodChange, scores, onScoresChange, raceKey }) {
  const { reference } = useReference()
  const { pointBuy, standardArray } = reference
  const race = reference.races.find((r) => r.key === raceKey)

  // For "roll the dice": the six totals rolled so far (a pool to hand out), and the dice behind them
  const [pool, setPool] = useState(() => (method === 'ROLLED' ? Object.values(scores) : null))
  const [rolls, setRolls] = useState(null)
  const [rolling, setRolling] = useState(false)
  const [rollError, setRollError] = useState(null)

  const spent = ABILITY_KEYS.reduce((sum, key) => sum + (pointBuy.costs[scores[key]] ?? 0), 0)
  const remaining = pointBuy.budget - spent

  async function roll() {
    setRolling(true)
    setRollError(null)
    try {
      const res = await axios.post(`${import.meta.env.VITE_API_URL}/rules/roll-abilities`)
      const totals = res.data.scores.map((s) => s.total)
      setPool(totals)
      setRolls(res.data.scores)
      onScoresChange(assignInOrder(totals))
    } catch (err) {
      setRollError(getErrorMessage(err))
    } finally {
      setRolling(false)
    }
  }

  function chooseMethod(next) {
    onMethodChange(next)
    if (next === 'POINT_BUY') {
      onScoresChange(assignInOrder(ABILITY_KEYS.map(() => pointBuy.min)))
    } else if (next === 'STANDARD_ARRAY') {
      onScoresChange(assignInOrder(standardArray))
    } else if (pool) {
      onScoresChange(assignInOrder(pool))
    } else {
      roll()
    }
  }

  // Picking a value another ability already holds swaps the two, so every
  // number in the pool is always used exactly once.
  function assign(ability, value) {
    const previous = scores[ability]
    const other = ABILITY_KEYS.find((key) => key !== ability && scores[key] === value)
    onScoresChange({ ...scores, [ability]: value, ...(other ? { [other]: previous } : {}) })
  }

  function step(ability, delta) {
    onScoresChange({ ...scores, [ability]: scores[ability] + delta })
  }

  const canIncrease = (ability) => {
    const score = scores[ability]
    return score < pointBuy.max && pointBuy.costs[score + 1] - pointBuy.costs[score] <= remaining
  }

  // (the fieldset below has min-w-0: a fieldset otherwise refuses to be narrower than its widest
  // content, which would push the whole page sideways on a phone)
  const choices = method === 'STANDARD_ARRAY' ? standardArray : (pool ?? [])
  const choiceValues = [...new Set(choices)].sort((a, b) => b - a)

  return (
    <fieldset className="min-w-0">
      <legend className="mb-2 block text-sm font-semibold text-stone-800">Ability scores</legend>

      <div role="radiogroup" aria-label="How to set ability scores" className="mb-3 flex flex-wrap gap-2">
        {METHODS.map((m) => (
          <button
            key={m.value}
            type="button"
            role="radio"
            aria-checked={method === m.value}
            onClick={() => method !== m.value && chooseMethod(m.value)}
            className={`rounded-md border-2 px-3 py-1.5 text-sm font-semibold focus:outline-none focus-visible:ring-2 focus-visible:ring-red-900 focus-visible:ring-offset-2 ${
              method === m.value
                ? 'border-stone-900 bg-stone-900 text-amber-50'
                : 'border-stone-400 bg-white text-stone-800 hover:bg-amber-100'
            }`}
          >
            {m.label}
          </button>
        ))}
      </div>
      <p className="mb-3 text-sm text-stone-700">{METHODS.find((m) => m.value === method).help}</p>

      {method === 'POINT_BUY' && (
        <p
          className={`mb-3 text-sm font-semibold ${remaining === 0 ? 'text-green-800' : 'text-stone-800'}`}
          aria-live="polite"
        >
          Points remaining: {remaining} of {pointBuy.budget}
        </p>
      )}

      {method === 'ROLLED' && (
        <div className="mb-3">
          <button
            type="button"
            onClick={roll}
            disabled={rolling}
            className="rounded-md border-2 border-red-900 bg-red-900 px-3 py-1.5 text-sm font-semibold text-amber-50 hover:bg-red-800 focus:outline-none focus-visible:ring-2 focus-visible:ring-red-900 focus-visible:ring-offset-2 disabled:opacity-60"
          >
            {rolling ? 'Rolling…' : pool ? 'Roll again' : 'Roll 4d6 × 6'}
          </button>
          {rolls && (
            <p className="mt-2 text-xs text-stone-600">
              Rolled:{' '}
              {rolls.map((r, i) => (
                <span key={i} className="mr-3 whitespace-nowrap">
                  {r.total} ({r.rolls.join(', ')}, dropped {r.dropped})
                </span>
              ))}
            </p>
          )}
          {rollError && <p role="alert" className="mt-2 text-sm text-red-800">{rollError}</p>}
        </div>
      )}

      <div className="overflow-x-auto rounded-md border-2 border-stone-800 bg-white/70">
        <table className="w-full text-left text-sm">
          <thead className="bg-stone-900 text-xs uppercase tracking-wide text-amber-100">
            <tr>
              <th scope="col" className="px-2 py-2 sm:px-3">Ability</th>
              <th scope="col" className="px-2 py-2 sm:px-3">Base</th>
              <th scope="col" className="px-2 py-2 sm:px-3">{race ? race.name : 'Race'}</th>
              <th scope="col" className="px-2 py-2 sm:px-3">Total</th>
              <th scope="col" className="px-2 py-2 sm:px-3">Mod</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-stone-300">
            {ABILITY_KEYS.map((key) => {
              const bonus = race?.bonuses[key] ?? 0
              const total = scores[key] + bonus
              return (
                <tr key={key}>
                  <th scope="row" className="px-2 py-2 sm:px-3 font-semibold">
                    {ABILITY_NAME[key]} <span className="text-xs font-normal text-stone-500">{ABILITY_SHORT[key]}</span>
                  </th>
                  <td className="px-2 py-2 sm:px-3">
                    {method === 'POINT_BUY' ? (
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          aria-label={`Decrease ${ABILITY_NAME[key]}`}
                          disabled={scores[key] <= pointBuy.min}
                          onClick={() => step(key, -1)}
                          className="h-7 w-7 rounded border-2 border-stone-600 font-bold hover:bg-amber-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-red-900 disabled:opacity-30"
                        >
                          −
                        </button>
                        <span className="w-6 text-center font-bold" aria-label={`${ABILITY_NAME[key]} base score`}>
                          {scores[key]}
                        </span>
                        <button
                          type="button"
                          aria-label={`Increase ${ABILITY_NAME[key]}`}
                          disabled={!canIncrease(key)}
                          onClick={() => step(key, 1)}
                          className="h-7 w-7 rounded border-2 border-stone-600 font-bold hover:bg-amber-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-red-900 disabled:opacity-30"
                        >
                          +
                        </button>
                      </div>
                    ) : (
                      <select
                        aria-label={`${ABILITY_NAME[key]} base score`}
                        value={scores[key]}
                        onChange={(e) => assign(key, Number(e.target.value))}
                        className="rounded border-2 border-stone-400 bg-white px-2 py-1 focus:outline-none focus:ring-2 focus:ring-stone-800/20"
                      >
                        {choiceValues.map((v) => (
                          <option key={v} value={v}>{v}</option>
                        ))}
                      </select>
                    )}
                  </td>
                  <td className="px-2 py-2 sm:px-3 text-stone-600">{bonus ? signed(bonus) : '—'}</td>
                  <td className="px-2 py-2 sm:px-3 font-display text-lg font-bold">{total}</td>
                  <td className="px-2 py-2 sm:px-3 font-semibold">{signed(modifierFor(total))}</td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </fieldset>
  )
}

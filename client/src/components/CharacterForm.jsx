import { useState } from 'react'
import axios from 'axios'
import AbilityScoreEditor from './AbilityScoreEditor.jsx'
import FormField from './FormField.jsx'
import SkillPicker from './SkillPicker.jsx'
import { useReference } from '../context/ReferenceContext.jsx'
import { ABILITY_KEYS, assignInOrder } from '../lib/abilities.js'
import { getErrorMessage } from '../lib/apiErrors.js'

/** A fresh form: a human fighter with the standard array dealt out in order */
export function emptyForm(reference) {
  return {
    name: '',
    race: 'human',
    characterClass: 'fighter',
    level: 1,
    alignment: '',
    background: '',
    notes: '',
    abilityMethod: 'STANDARD_ARRAY',
    scores: assignInOrder(reference.standardArray),
    skills: [],
  }
}

/** Turn a saved character (or a random draft from the API) into form state */
export function formFromCharacter(c) {
  return {
    name: c.name,
    race: c.race,
    characterClass: c.characterClass,
    level: c.level,
    alignment: c.alignment ?? '',
    background: c.background ?? '',
    notes: c.notes ?? '',
    abilityMethod: c.abilityMethod,
    scores: c.abilities ?? Object.fromEntries(ABILITY_KEYS.map((k) => [k, c[k]])),
    skills: c.skills,
  }
}

/** The flat JSON body the API expects */
export function toPayload(form) {
  return {
    name: form.name.trim(),
    race: form.race,
    characterClass: form.characterClass,
    level: Number(form.level),
    alignment: form.alignment || null,
    background: form.background.trim() || null,
    abilityMethod: form.abilityMethod,
    ...form.scores,
    skills: form.skills,
    notes: form.notes.trim() || null,
  }
}

// One form for both creating and editing a character
export default function CharacterForm({ initial, onSubmit, submitLabel, submitting, serverErrors, canRandomize }) {
  const { reference } = useReference()
  const [form, setForm] = useState(initial)
  const [fieldErrors, setFieldErrors] = useState({})
  const [randomizing, setRandomizing] = useState(false)
  const [randomError, setRandomError] = useState(null)

  const characterClass = reference.classes.find((c) => c.key === form.characterClass)
  const set = (changes) => setForm((f) => ({ ...f, ...changes }))

  const changeClass = (key) => {
    const next = reference.classes.find((c) => c.key === key)
    // Keep only the chosen skills the new class is allowed to take
    set({ characterClass: key, skills: form.skills.filter((s) => next.skillChoices.options.includes(s)) })
  }

  async function randomize() {
    setRandomizing(true)
    setRandomError(null)
    try {
      const res = await axios.get(`${import.meta.env.VITE_API_URL}/rules/random-character`)
      setForm(formFromCharacter(res.data))
      setFieldErrors({})
    } catch (err) {
      setRandomError(getErrorMessage(err))
    } finally {
      setRandomizing(false)
    }
  }

  function handleSubmit(e) {
    e.preventDefault()
    const errors = {}
    if (!form.name.trim()) errors.name = 'Every hero needs a name.'
    const level = Number(form.level)
    if (!Number.isInteger(level) || level < 1 || level > reference.maxLevel) {
      errors.level = `Level must be a whole number from 1 to ${reference.maxLevel}.`
    }
    if (form.skills.length !== characterClass.skillChoices.count) {
      errors.skills = `Choose exactly ${characterClass.skillChoices.count} skills for a ${characterClass.name}.`
    }
    setFieldErrors(errors)
    if (Object.keys(errors).length > 0) return

    onSubmit(toPayload(form))
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-8" noValidate>
      {canRandomize && (
        <div className="flex flex-wrap items-center gap-3 rounded-lg border-2 border-dashed border-red-900/60 bg-amber-100/60 p-4">
          <button
            type="button"
            onClick={randomize}
            disabled={randomizing}
            className="rounded-md border-2 border-red-900 bg-red-900 px-4 py-2 text-sm font-semibold text-amber-50 hover:bg-red-800 focus:outline-none focus-visible:ring-2 focus-visible:ring-red-900 focus-visible:ring-offset-2 disabled:opacity-60"
          >
            {randomizing ? 'Conjuring…' : 'Randomize everything'}
          </button>
          <p className="text-sm text-stone-700">Fills in a complete, legal hero you can tweak before saving.</p>
          {randomError && <p role="alert" className="w-full text-sm text-red-800">{randomError}</p>}
        </div>
      )}

      <section aria-labelledby="basics" className="space-y-4">
        <h2 id="basics" className="font-display text-2xl font-bold">The basics</h2>
        <FormField
          label="Character name"
          name="name"
          value={form.name}
          maxLength={60}
          onChange={(e) => set({ name: e.target.value })}
          error={fieldErrors.name}
          placeholder="Elowen Moonshadow"
        />
        <div className="grid gap-4 sm:grid-cols-2">
          <FormField as="select" label="Race" name="race" value={form.race} onChange={(e) => set({ race: e.target.value })}>
            {reference.races.map((r) => (
              <option key={r.key} value={r.key}>{r.name}</option>
            ))}
          </FormField>
          <FormField as="select" label="Class" name="characterClass" value={form.characterClass} onChange={(e) => changeClass(e.target.value)}>
            {reference.classes.map((c) => (
              <option key={c.key} value={c.key}>{c.name}</option>
            ))}
          </FormField>
          <FormField
            label="Level"
            name="level"
            type="number"
            min={1}
            max={reference.maxLevel}
            value={form.level}
            onChange={(e) => set({ level: e.target.value })}
            error={fieldErrors.level}
          />
          <FormField as="select" label="Alignment" name="alignment" value={form.alignment} onChange={(e) => set({ alignment: e.target.value })}>
            <option value="">Unaligned</option>
            {reference.alignments.map((a) => (
              <option key={a.key} value={a.key}>{a.name}</option>
            ))}
          </FormField>
        </div>
        <FormField
          label="Background"
          name="background"
          value={form.background}
          maxLength={60}
          onChange={(e) => set({ background: e.target.value })}
          hint="Free text, e.g. Acolyte, Soldier, Sage."
        />
      </section>

      <section aria-labelledby="abilities" className="space-y-4">
        <h2 id="abilities" className="font-display text-2xl font-bold">Abilities &amp; skills</h2>
        <AbilityScoreEditor
          method={form.abilityMethod}
          onMethodChange={(abilityMethod) => set({ abilityMethod })}
          scores={form.scores}
          onScoresChange={(scores) => set({ scores })}
          raceKey={form.race}
        />
        <SkillPicker
          characterClass={characterClass}
          skills={reference.skills}
          selected={form.skills}
          onChange={(skills) => set({ skills })}
          error={fieldErrors.skills}
        />
      </section>

      <section aria-labelledby="notes-heading" className="space-y-4">
        <h2 id="notes-heading" className="font-display text-2xl font-bold">Notes</h2>
        <FormField
          as="textarea"
          label="Backstory, gear, reminders"
          name="notes"
          rows={5}
          maxLength={5000}
          value={form.notes}
          onChange={(e) => set({ notes: e.target.value })}
        />
      </section>

      {serverErrors?.length > 0 && (
        <div role="alert" className="rounded-lg border-2 border-red-800 bg-red-50 p-4 text-sm text-red-900">
          <p className="font-semibold">That character can&apos;t be saved yet:</p>
          <ul className="mt-1 list-disc pl-5">
            {serverErrors.map((message) => (
              <li key={message}>{message}</li>
            ))}
          </ul>
        </div>
      )}

      <button
        type="submit"
        disabled={submitting}
        className="w-full rounded-md bg-red-900 px-4 py-3 font-display text-lg font-bold text-amber-50 transition hover:bg-red-800 focus:outline-none focus-visible:ring-2 focus-visible:ring-red-900 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto sm:px-10"
      >
        {submitting ? 'Saving…' : submitLabel}
      </button>
    </form>
  )
}

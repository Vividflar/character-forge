import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { render, screen, waitFor, cleanup, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'

vi.mock('axios', () => ({
  default: { isCancel: (e) => e?.name === 'CanceledError', get: vi.fn(), post: vi.fn(), patch: vi.fn(), delete: vi.fn() },
}))
import axios from 'axios'
import App from './App.jsx'

const API = import.meta.env.VITE_API_URL
const err = (status, message) => Object.assign(new Error(String(status)), { response: { status, data: { message } } })
const later = (fn) => new Promise((res, rej) => setTimeout(() => { try { res(fn()) } catch (e) { rej(e) } }, 3))

// A small version of the game data the API serves
const reference = {
  abilities: [],
  races: [
    { key: 'human', name: 'Human', speed: 30, bonuses: { strength: 1, dexterity: 1, constitution: 1, intelligence: 1, wisdom: 1, charisma: 1 } },
    { key: 'elf', name: 'Elf', speed: 30, bonuses: { dexterity: 2 } },
  ],
  classes: [
    { key: 'fighter', name: 'Fighter', hitDie: 10, savingThrows: ['strength', 'constitution'], skillChoices: { count: 2, options: ['athletics', 'perception', 'stealth'] } },
    { key: 'wizard', name: 'Wizard', hitDie: 6, savingThrows: ['intelligence', 'wisdom'], skillChoices: { count: 2, options: ['arcana', 'history', 'insight'] } },
  ],
  skills: [
    { key: 'arcana', name: 'Arcana', ability: 'intelligence' },
    { key: 'athletics', name: 'Athletics', ability: 'strength' },
    { key: 'history', name: 'History', ability: 'intelligence' },
    { key: 'insight', name: 'Insight', ability: 'wisdom' },
    { key: 'perception', name: 'Perception', ability: 'wisdom' },
    { key: 'stealth', name: 'Stealth', ability: 'dexterity' },
  ],
  alignments: [{ key: 'neutral-good', name: 'Neutral Good' }, { key: 'chaotic-good', name: 'Chaotic Good' }],
  standardArray: [15, 14, 13, 12, 10, 8],
  pointBuy: { budget: 27, min: 8, max: 15, costs: { 8: 0, 9: 1, 10: 2, 11: 3, 12: 4, 13: 5, 14: 7, 15: 9 } },
  maxLevel: 20,
}

const elfWizard = () => ({
  id: 1, userId: 1, name: 'Elowen', race: 'elf', characterClass: 'wizard', level: 1, alignment: 'neutral-good',
  background: 'Sage', abilityMethod: 'STANDARD_ARRAY',
  strength: 8, dexterity: 13, constitution: 14, intelligence: 15, wisdom: 12, charisma: 10,
  skills: ['arcana', 'history'], currentHp: 8, notes: 'Carries a very old book.',
  derived: {
    finalScores: { strength: 8, dexterity: 15, constitution: 14, intelligence: 15, wisdom: 12, charisma: 10 },
    modifiers: { strength: -1, dexterity: 2, constitution: 2, intelligence: 2, wisdom: 1, charisma: 0 },
    proficiencyBonus: 2, hitDie: 6, maxHp: 8, armorClass: 12, initiative: 2, speed: 30, passivePerception: 11,
    savingThrows: [
      { ability: 'strength', modifier: -1, proficient: false }, { ability: 'dexterity', modifier: 2, proficient: false },
      { ability: 'constitution', modifier: 2, proficient: false }, { ability: 'intelligence', modifier: 4, proficient: true },
      { ability: 'wisdom', modifier: 3, proficient: true }, { ability: 'charisma', modifier: 0, proficient: false },
    ],
    skills: [
      { key: 'arcana', name: 'Arcana', ability: 'intelligence', modifier: 4, proficient: true },
      { key: 'history', name: 'History', ability: 'intelligence', modifier: 4, proficient: true },
      { key: 'stealth', name: 'Stealth', ability: 'dexterity', modifier: 2, proficient: false },
    ],
  },
})

const draft = () => ({
  name: 'Brynn Ironbloom', race: 'human', characterClass: 'fighter', level: 1, alignment: 'chaotic-good', background: 'Soldier',
  abilityMethod: 'STANDARD_ARRAY',
  abilities: { strength: 15, dexterity: 13, constitution: 14, intelligence: 8, wisdom: 12, charisma: 10 },
  skills: ['athletics', 'perception'],
})

let calls, characters, failListOnce

const get = (url, config = {}) => {
  const path = url.replace(API, '')
  calls.push({ method: 'get', path, headers: config.headers })
  return later(() => {
    if (path === '/rules/reference') return { data: reference }
    if (path === '/rules/random-character') return { data: draft() }
    if (path === '/users/profile') {
      if (config.headers?.Authorization !== 'Bearer tok-1') throw err(401, 'Unauthorized')
      return { data: { id: 1, email: 'pat@x.com', name: 'Pat' } }
    }
    if (path === '/characters') {
      if (failListOnce) { failListOnce = false; throw err(500, 'boom') }
      return { data: characters }
    }
    const m = path.match(/^\/characters\/(\d+)$/)
    if (m) {
      const c = characters.find((x) => x.id === Number(m[1]))
      if (!c) throw err(404, 'Character not found')
      return { data: c }
    }
    throw err(404, 'not found ' + path)
  })
}
const post = (url, body, config = {}) => {
  const path = url.replace(API, '')
  calls.push({ method: 'post', path, body, headers: config.headers })
  return later(() => {
    if (path === '/auth/login') {
      if (body.password !== 'Password123!') throw err(401, 'Invalid email or password')
      return { data: { access_token: 'tok-1' } }
    }
    if (path === '/auth/register') return { data: { id: 2, email: body.email, name: body.name } }
    if (path === '/rules/roll-abilities') return { data: { scores: [13, 12, 11, 10, 9, 8].map((total) => ({ rolls: [total, 1, 1, 1], dropped: 1, total })) } }
    if (path === '/rules/roll') {
      if (body.notation === 'nonsense') throw err(400, ['notation must look like 2d6+3'])
      return { data: { notation: body.notation, rolls: [4, 5], modifier: 3, total: 12 } }
    }
    if (path === '/characters') {
      if (body.skills.length === 0) throw err(400, ['Wizards choose exactly 2 skills'])
      const created = { ...elfWizard(), id: 7, name: body.name }
      characters.push(created) // so the sheet page can load it afterwards
      return { data: created }
    }
    throw err(404, 'not found ' + path)
  })
}
const patch = (url, body, config = {}) => {
  const path = url.replace(API, '')
  calls.push({ method: 'patch', path, body, headers: config.headers })
  return later(() => {
    const c = characters.find((x) => x.id === Number(path.split('/')[2]))
    Object.assign(c, { currentHp: Math.min(Math.max(body.currentHp, 0), c.derived.maxHp) })
    return { data: { ...c } }
  })
}
const del = (url, config = {}) => {
  const path = url.replace(API, '')
  calls.push({ method: 'delete', path, headers: config.headers })
  return later(() => ({ data: { id: 1 } }))
}

const loginAs = () => {
  localStorage.setItem('token', 'tok-1')
  localStorage.setItem('user', JSON.stringify({ id: 1, email: 'pat@x.com', name: 'Pat' }))
}
const renderApp = (route = '/') => render(<MemoryRouter initialEntries={[route]}><App /></MemoryRouter>)
const sent = (method, path) => calls.filter((c) => c.method === method && c.path === path)

beforeEach(() => {
  localStorage.clear()
  calls = []
  characters = [elfWizard()]
  failListOnce = false
  axios.get.mockImplementation(get)
  axios.post.mockImplementation(post)
  axios.patch.mockImplementation(patch)
  axios.delete.mockImplementation(del)
  vi.spyOn(window, 'confirm').mockReturnValue(true)
})
afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
})

describe('home page', () => {
  it('rolls a random hero and invites a visitor to register', async () => {
    const user = userEvent.setup()
    renderApp('/')
    await user.click(screen.getByRole('button', { name: 'Roll a random hero' }))
    const hero = await screen.findByRole('region', { name: 'Your random hero' })
    expect(within(hero).getByText('Brynn Ironbloom')).toBeTruthy()
    expect(within(hero).getByText(/Human Fighter/)).toBeTruthy()
    expect(within(hero).getByRole('link', { name: /Create a free account/ })).toBeTruthy()
  })

  it('lets a logged-in user save the hero straight to their characters', async () => {
    loginAs()
    const user = userEvent.setup()
    renderApp('/')
    await user.click(screen.getByRole('button', { name: 'Roll a random hero' }))
    await user.click(await screen.findByRole('button', { name: 'Save this hero' }))
    await waitFor(() => expect(sent('post', '/characters')).toHaveLength(1))
    // The API wants flat ability fields, not the nested "abilities" object
    expect(sent('post', '/characters')[0].body).toMatchObject({
      name: 'Brynn Ironbloom', race: 'human', characterClass: 'fighter', strength: 15, dexterity: 13, skills: ['athletics', 'perception'],
    })
    expect(sent('post', '/characters')[0].body).not.toHaveProperty('abilities')
    await screen.findByRole('heading', { name: 'Brynn Ironbloom' })
  })
})

describe('auth', () => {
  it('sends a logged-out visitor from a private page to log in, then back', async () => {
    const user = userEvent.setup()
    renderApp('/characters')
    await screen.findByRole('heading', { name: 'Log in' })
    expect(screen.getByText('Please log in to continue.')).toBeTruthy()

    await user.type(screen.getByLabelText('Email'), 'pat@x.com')
    await user.type(screen.getByLabelText('Password'), 'wrong')
    await user.click(screen.getByRole('button', { name: 'Log in' }))
    expect((await screen.findByRole('alert')).textContent).toBe('Incorrect email or password.')
    expect(localStorage.getItem('token')).toBeNull()

    await user.clear(screen.getByLabelText('Password'))
    await user.type(screen.getByLabelText('Password'), 'Password123!')
    await user.click(screen.getByRole('button', { name: 'Log in' }))
    await screen.findByRole('heading', { name: 'My characters' })
    expect(localStorage.getItem('token')).toBe('tok-1')
    expect(screen.getByText('Hi, Pat')).toBeTruthy()
  })

  it('register checks the passwords match, then creates the account and logs in', async () => {
    const user = userEvent.setup()
    renderApp('/register')
    await user.type(screen.getByLabelText('Name'), 'Pat')
    await user.type(screen.getByLabelText('Email'), 'pat@x.com')
    await user.type(screen.getByLabelText('Password'), 'Password123!')
    await user.type(screen.getByLabelText('Confirm password'), 'different')
    await user.click(screen.getByRole('button', { name: 'Create account' }))
    expect(screen.getByText("The passwords don't match.")).toBeTruthy()
    expect(sent('post', '/auth/register')).toHaveLength(0)

    await user.clear(screen.getByLabelText('Confirm password'))
    await user.type(screen.getByLabelText('Confirm password'), 'Password123!')
    await user.click(screen.getByRole('button', { name: 'Create account' }))
    await screen.findByRole('heading', { name: 'My characters' })
    expect(sent('post', '/auth/register')[0].body).not.toHaveProperty('confirmPassword')
  })

  it('discards an expired token and asks the user to log in again', async () => {
    localStorage.setItem('token', 'expired')
    localStorage.setItem('user', JSON.stringify({ id: 1, name: 'Pat' }))
    renderApp('/characters')
    await screen.findByRole('heading', { name: 'Log in' })
    expect(localStorage.getItem('token')).toBeNull()
  })
})

describe('my characters', () => {
  it('lists characters as cards', async () => {
    loginAs()
    renderApp('/characters')
    const card = await screen.findByRole('link', { name: /Elowen/ })
    expect(card.textContent).toMatch(/Level 1 Elf Wizard/)
    expect(card.textContent).toMatch(/8\/8/)
  })

  it('shows an empty state', async () => {
    loginAs()
    characters = []
    renderApp('/characters')
    await screen.findByText('No heroes yet')
  })

  it('shows an error with a working retry', async () => {
    loginAs()
    failListOnce = true // the first request for the list fails, the retry works
    const user = userEvent.setup()
    renderApp('/characters')
    const alert = await screen.findByRole('alert')
    await user.click(within(alert).getByRole('button', { name: 'Try again' }))
    await screen.findByRole('link', { name: /Elowen/ })
  })

  it('"Quick random hero" rolls one and saves it in one click', async () => {
    loginAs()
    const user = userEvent.setup()
    renderApp('/characters')
    await user.click(await screen.findByRole('button', { name: 'Quick random hero' }))
    await waitFor(() => expect(sent('post', '/characters')).toHaveLength(1))
  })
})

describe('character builder', () => {
  const open = async () => {
    loginAs()
    const user = userEvent.setup()
    renderApp('/characters/new')
    await screen.findByRole('heading', { name: 'New character' })
    return user
  }

  it('point buy: tracks the budget and stops you overspending', async () => {
    const user = await open()
    await user.click(screen.getByRole('radio', { name: 'Point buy' }))
    expect(screen.getByText('Points remaining: 27 of 27')).toBeTruthy()

    // 15 costs 9 points: three of them use the whole budget
    for (const ability of ['Strength', 'Dexterity', 'Constitution']) {
      for (let i = 0; i < 7; i++) await user.click(screen.getByRole('button', { name: `Increase ${ability}` }))
    }
    expect(screen.getByText('Points remaining: 0 of 27')).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Increase Intelligence' }).disabled).toBe(true)
    expect(screen.getByRole('button', { name: 'Increase Strength' }).disabled).toBe(true) // already at 15

    await user.click(screen.getByRole('button', { name: 'Decrease Strength' }))
    expect(screen.getByText('Points remaining: 2 of 27')).toBeTruthy()
  })

  it('standard array: choosing a number someone else holds swaps the two', async () => {
    const user = await open()
    const str = screen.getByLabelText('Strength base score')
    const dex = screen.getByLabelText('Dexterity base score')
    expect(str.value).toBe('15')
    expect(dex.value).toBe('14')
    await user.selectOptions(str, '14')
    expect(str.value).toBe('14')
    expect(dex.value).toBe('15')
  })

  it('shows what the race adds on top of the base score', async () => {
    const user = await open()
    await user.selectOptions(screen.getByLabelText('Race'), 'elf')
    const dexRow = screen.getByRole('row', { name: /Dexterity/ })
    expect(within(dexRow).getByText('+2')).toBeTruthy() // the elf bonus
    expect(within(dexRow).getByText('16')).toBeTruthy() // base 14 + 2
  })

  it('roll the dice: asks the server, then hands the totals out', async () => {
    const user = await open()
    await user.click(screen.getByRole('radio', { name: 'Roll the dice' }))
    await waitFor(() => expect(screen.getByLabelText('Strength base score').value).toBe('13'))
    expect(sent('post', '/rules/roll-abilities')).toHaveLength(1)
    expect(screen.getByLabelText('Charisma base score').value).toBe('8')
  })

  it('limits skills to the number the class gets, and changing class drops invalid ones', async () => {
    const user = await open()
    await user.click(screen.getByLabelText(/Athletics/))
    await user.click(screen.getByLabelText(/Perception/))
    expect(screen.getByLabelText(/Stealth/).disabled).toBe(true) // fighters choose 2
    expect(screen.getByText(/choose 2 \(2 chosen\)/)).toBeTruthy()

    await user.selectOptions(screen.getByLabelText('Class'), 'wizard')
    expect(screen.getByText(/choose 2 \(0 chosen\)/)).toBeTruthy() // fighter skills don't carry over
  })

  it('checks the form before sending anything', async () => {
    const user = await open()
    await user.click(screen.getByRole('button', { name: 'Create character' }))
    expect(screen.getByText('Every hero needs a name.')).toBeTruthy()
    expect(screen.getByText(/Choose exactly 2 skills for a Fighter/)).toBeTruthy()
    expect(sent('post', '/characters')).toHaveLength(0)
  })

  it('sends a flat, correct payload and opens the new sheet', async () => {
    const user = await open()
    await user.type(screen.getByLabelText('Character name'), 'Thorn')
    await user.click(screen.getByLabelText(/Athletics/))
    await user.click(screen.getByLabelText(/Perception/))
    await user.click(screen.getByRole('button', { name: 'Create character' }))

    await waitFor(() => expect(sent('post', '/characters')).toHaveLength(1))
    expect(sent('post', '/characters')[0].body).toMatchObject({
      name: 'Thorn', race: 'human', characterClass: 'fighter', level: 1, abilityMethod: 'STANDARD_ARRAY',
      strength: 15, dexterity: 14, skills: ['athletics', 'perception'], alignment: null,
    })
    expect(sent('post', '/characters')[0].headers.Authorization).toBe('Bearer tok-1')
    await screen.findByRole('heading', { name: 'Thorn' })
  })

  it('"Randomize everything" fills in a whole character', async () => {
    const user = await open()
    await user.click(screen.getByRole('button', { name: 'Randomize everything' }))
    await waitFor(() => expect(screen.getByLabelText('Character name').value).toBe('Brynn Ironbloom'))
    expect(screen.getByLabelText(/Athletics/).checked).toBe(true)
    expect(screen.getByLabelText('Strength base score').value).toBe('15')
  })

  it('shows what the server rejected', async () => {
    const user = await open()
    await user.selectOptions(screen.getByLabelText('Class'), 'wizard')
    await user.type(screen.getByLabelText('Character name'), 'Nope')
    await user.click(screen.getByLabelText(/Arcana/))
    await user.click(screen.getByLabelText(/History/))
    axios.post.mockImplementationOnce(() => Promise.reject(err(400, ['Wizards choose exactly 2 skills', 'Unknown alignment "x"'])))
    await user.click(screen.getByRole('button', { name: 'Create character' }))
    const alert = await screen.findByRole('alert')
    expect(within(alert).getByText('Wizards choose exactly 2 skills')).toBeTruthy()
    expect(within(alert).getByText('Unknown alignment "x"')).toBeTruthy()
  })

  it('editing loads the saved character into the form', async () => {
    loginAs()
    renderApp('/characters/1/edit')
    await screen.findByRole('heading', { name: 'Edit Elowen' })
    expect(screen.getByLabelText('Character name').value).toBe('Elowen')
    expect(screen.getByLabelText('Race').value).toBe('elf')
    expect(screen.getByLabelText(/Arcana/).checked).toBe(true)
    expect(screen.queryByRole('button', { name: 'Randomize everything' })).toBeNull()
  })
})

describe('character sheet', () => {
  const open = async () => {
    loginAs()
    const user = userEvent.setup()
    renderApp('/characters/1')
    await screen.findByRole('heading', { name: 'Elowen' })
    return user
  }

  it('shows the calculated sheet', async () => {
    await open()
    expect(screen.getByText(/Level 1 Elf Wizard · Neutral Good · Sage/)).toBeTruthy()
    expect(screen.getByLabelText('Intelligence modifier').textContent).toBe('+2')
    expect(screen.getByLabelText('Dexterity score').textContent).toBe('15') // 13 + 2 elf
    expect(screen.getByLabelText('Strength modifier').textContent).toBe('\u22121')
    expect(screen.getByText('Armor class').nextSibling.textContent).toBe('12')
    expect(screen.getByRole('progressbar', { name: 'Hit points' }).getAttribute('aria-valuenow')).toBe('8')
    expect(screen.getByText('Carries a very old book.')).toBeTruthy()
  })

  it('tracks damage and healing through the API, never beyond the maximum', async () => {
    const user = await open()
    await user.click(screen.getByRole('button', { name: 'Take 5 damage' }))
    await waitFor(() => expect(screen.getByRole('progressbar', { name: 'Hit points' }).getAttribute('aria-valuenow')).toBe('3'))
    expect(sent('patch', '/characters/1')[0].body).toEqual({ currentHp: 3 })
    await user.click(screen.getByRole('button', { name: 'Full heal' }))
    await waitFor(() => expect(screen.getByRole('progressbar', { name: 'Hit points' }).getAttribute('aria-valuenow')).toBe('8'))
  })

  it('rolls a d20 check with the right modifier and flags a natural 20', async () => {
    const user = await open()
    vi.spyOn(Math, 'random').mockReturnValue(0.99) // d20 shows 20
    await user.click(screen.getByRole('button', { name: 'Roll Arcana' }))
    const history = screen.getByRole('list', { name: 'Roll history' })
    expect(within(history).getByText('= 24')).toBeTruthy() // 20 + 4
    expect(within(history).getByText('Natural 20!')).toBeTruthy()

    Math.random.mockReturnValue(0) // d20 shows 1
    await user.click(screen.getByRole('button', { name: 'Roll Strength check' }))
    expect(within(history).getByText('= 0')).toBeTruthy() // 1 + (-1)
    expect(within(history).getByText('Natural 1')).toBeTruthy()
  })

  it('rolls any dice through the API, and shows a bad notation', async () => {
    const user = await open()
    await user.type(screen.getByLabelText('Roll any dice'), '2d6+3')
    await user.click(screen.getByRole('button', { name: 'Roll' }))
    expect(await screen.findByText('= 12')).toBeTruthy()
    expect(sent('post', '/rules/roll')[0].body).toEqual({ notation: '2d6+3' })

    await user.clear(screen.getByLabelText('Roll any dice'))
    await user.type(screen.getByLabelText('Roll any dice'), 'nonsense')
    await user.click(screen.getByRole('button', { name: 'Roll' }))
    expect((await screen.findAllByRole('alert'))[0].textContent).toMatch(/notation must look like/)
  })

  it('deletes after confirmation and returns to the list', async () => {
    const user = await open()
    await user.click(screen.getByRole('button', { name: 'Delete' }))
    await waitFor(() => expect(sent('delete', '/characters/1')).toHaveLength(1))
    await screen.findByRole('heading', { name: 'My characters' })
  })

  it('does not delete if the user cancels the confirmation', async () => {
    window.confirm.mockReturnValue(false)
    const user = await open()
    await user.click(screen.getByRole('button', { name: 'Delete' }))
    expect(sent('delete', '/characters/1')).toHaveLength(0)
  })

  it('says so when the character does not exist (or belongs to someone else)', async () => {
    loginAs()
    renderApp('/characters/99')
    await screen.findByText('Character not found')
  })

  it('has a print button for the PDF export', async () => {
    const print = vi.fn()
    window.print = print
    const user = await open()
    await user.click(screen.getByRole('button', { name: 'Print / save as PDF' }))
    expect(print).toHaveBeenCalledOnce()
  })
})

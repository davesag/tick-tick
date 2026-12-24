import { help, inventory, load, start, step, type Adventure, type Line, type Result } from '../src/engine/game.ts'
import { directions } from '../src/engine/world.ts'
import {
  cap, deadlineStatus, entryBlock, goalBlock, hasCombat, outcomeTitle, passageWarning, patrolStatus,
  questBlock, scope, usableWeapons
} from '../src/engine/scene.ts'
import { withinReach } from '../src/engine/pickup.ts'
import { drawBanner, setBanner, updateBanner } from './banners/index.ts'

declare const ADVENTURES: Record<string, string>

const get = (id: string) => document.getElementById(id)!
const log = get('log')
const input = get('command') as HTMLInputElement
const picker = get('file') as HTMLInputElement
const dialog = get('prompt') as HTMLDialogElement
const library = get('library')
const adventure = get('adventure')
const brand = get('brand')
const systemName = document.title
const history: string[] = []
let index = 0
let game: Adventure
let result: Result

function paragraph(parent: HTMLElement, text: string, tone = '') {
  const p = document.createElement('p')
  p.className = tone
  p.textContent = text
  parent.append(p)
}

function lettering(element: HTMLElement, name: string, minLength = 5) {
  element.textContent = name
  element.setAttribute('aria-label', name)
  // Pixel lettering for short titles. Other scripts and longer names use the system face.
  const font: Record<string, string> = {
    A:'ehhvhhh',B:'uhhuhhu',C:'fgggggf',D:'uhhhhhu',E:'vgguggv',F:'vgguggg',
    G:'fggnhhf',H:'hhhvhhh',I:'e44444e',J:'71111he',K:'hikokih',L:'ggggggv',M:'hrllhhh',
    N:'hpljhhh',O:'ehhhhhe',P:'uhhuggg',Q:'ehhhlib',R:'uhhukih',S:'fgge11u',
    T:'v444444',U:'hhhhhhe',V:'hhhhha4',W:'hhhllla',X:'hha4ahh',Y:'hha4444',Z:'v1248gv',' ':'0000000'
  }
  const letters = [...name.toUpperCase()]
  if (letters.length < minLength || letters.length > 13 || !letters.every(c => font[c])) return
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg')
  const path = document.createElementNS(svg.namespaceURI, 'path')
  let d = ''
  let x = 0
  for (const c of letters) {
    for (const [row, bits] of [...font[c]].entries()) {
      for (let j = 0; j < 5; j++) {
        if (parseInt(bits, 32) & (16 >> j)) d += `M${x + j * 4} ${row * 4}h5v4h-5z`
      }
    }
    x += c === ' ' ? 12 : 25
  }
  path.setAttribute('d', d)
  svg.setAttribute('viewBox', `0 0 ${x - 4} 28`)
  svg.setAttribute('aria-hidden', 'true')
  svg.append(path)
  element.replaceChildren(svg)
}

function showDialog(heading: string, lines: string[], confirm?: () => void, action = 'Restart') {
  get('dialog-title').textContent = heading
  get('message').replaceChildren()
  for (const text of lines) paragraph(get('message'), text)
  const button = get('confirm')
  button.hidden = !confirm
  button.textContent = action
  button.onclick = () => { dialog.close(); confirm?.() }
  dialog.showModal()
}

function commandButton(command: string, label: string = command) {
  const button = document.createElement('button')
  button.type = 'button'
  button.textContent = label
  button.onclick = () => submit(command)
  return button
}

function suggestions() {
  const s = result.session
  if (result.quit || s.outcome !== 'playing') return ['restart']
  const refs = scope(game, s)
  const foe = refs.find(r => r.type === 'enemy')
  const guard = patrolStatus(game, s)
  const options = []
  if (foe) {
    const weapons = usableWeapons(s, refs, foe)
    if (weapons.some(r => r.weapon === 'gun')) options.push('shoot')
    const saw = weapons.find(r => r.weapon === 'saw')
    if (saw) options.push(`use ${saw.name}`)
    if (s.enemy?.mark) {
      const escape = (['west', 'east', 'south', 'north', 'up', 'down'] as const).find(dir => {
        const link = game.exits[s.at][dir]
        return link && !entryBlock(game, s, link.to) && link.to !== s.enemy?.at &&
          (guard?.safe || (link.to !== guard?.at && link.to !== guard?.next)) &&
          (!link.door || (s.doors[link.door] === 'open' && !passageWarning(game, s, link.door)))
      })
      if (escape) options.push(escape === 'west' ? 'duck left' : escape === 'east' ? 'duck right' : escape)
    }
    if (foe.distance === 1 && !saw) options.push('punch')
  }
  const local = game.places[s.at].commands
  const suggest = (command: string) => local?.[command]?.[0] ?? game.commands?.[command]?.[0] ?? command
  for (const [id, task] of Object.entries(game.quests)) {
    if (task.at === s.at && !questBlock(game, s, id)) options.push(task.command)
  }
  for (const fixture of refs.filter(r => r.type === 'fixture')) {
    if (fixture.id !== '$goal') options.push(suggest(`use ${fixture.name}`))
    else if (!goalBlock(game, s)) options.unshift(suggest(`activate ${fixture.name}`))
  }
  const clothing = refs.find(r => r.held && s.items[r.id] === '$held' && game.items[r.id].kind === 'wearable')
  if (clothing) options.push(`wear ${clothing.name}`)
  const door = refs.find(r => r.type === 'door' && s.doors[r.id] !== 'open')
  if (door && s.doors[door.id] === 'closed') options.push(`open ${door.name}`)
  if (door && s.doors[door.id] === 'locked' && s.items[game.doors[door.id].key!] === '$held') options.push(`unlock ${door.name}`)
  const kit = refs.find(r => r.held && game.items[r.id].kind === 'heal')
  if (kit && s.hp < game.hp) options.push(`use ${kit.name}`)
  const nearby = refs.filter(withinReach)
  const pickup = nearby.find(r => r.arrived) ?? nearby[0]
  if (pickup) {
    const command = `take ${pickup.name}`
    options.push(suggest(command))
  }
  if (nearby.length > 1) options.push('take all')
  if (!hasCombat(game) && !game.patrol) {
    for (const dir of directions) {
      const link = game.exits[s.at][dir]
      if (!link || entryBlock(game, s, link.to) || (link.door && s.doors[link.door] !== 'open')) continue
      if (link.door && passageWarning(game, s, link.door)) options.push('wait')
      else options.push(game.places[s.at].commands?.[dir]?.[0] ?? game.commands?.[dir]?.[0] ?? (dir === 'up' || dir === 'down' ? `go ${dir}stairs` : `go ${dir}`))
    }
  }
  const common = game.patrol ? ['wait', 'look', 'listen', 'search', 'inventory'] : ['look', 'listen', 'examine', 'search', 'inventory']
  if (options.length > 1) common.splice(common.indexOf(game.patrol ? 'look' : 'examine'), 1)
  return [...options.slice(0, 2), ...common]
}

function status() {
  const s = result.session
  const playing = !result.quit && s.outcome === 'playing'
  brand.classList.toggle('odd', s.turn % 2 === 1)
  adventure.classList.toggle('in-progress', playing && s.turn > 0)
  const guard = patrolStatus(game, s)
  const patrol = get('patrol')
  patrol.hidden = !playing || !guard?.nearby
  patrol.classList.toggle('incoming', !!guard?.incoming)
  patrol.textContent = guard?.label ?? ''
  get('location').textContent = game.places[s.at].name
  get('turn').textContent = `Turn ${String(s.turn).padStart(2, '0')}`
  const clock = deadlineStatus(game, s)
  const state = clock?.stage?.state
  const crossing = Object.values(game.doors).find(door => door.during)?.during
  const ready = crossing && crossing.state === state
  const won = s.outcome === 'won' || s.outcome === 'escaped'
  const signal = won && crossing?.risk ? true : playing ? ready : undefined
  updateBanner(won ? undefined : clock?.progress, signal)
  const gauge = get('deadline')
  gauge.hidden = !playing || !clock
  if (clock) {
    get('state').hidden = !state
    get('state').textContent = state ?? ''
    get('state').classList.toggle('ready', !!ready)
    get('threat').textContent = clock.name
    get('reading').textContent = clock.value
    get('remaining').textContent = clock.time
    get('level').style.width = `${100 * clock.progress}%`
    gauge.classList.toggle('urgent', clock.remaining <= 3)
  }
  get('hp').textContent = `${s.hp}/${game.hp}`
  get('ammo').textContent = String(s.ammo)
  get('meter').replaceChildren()
  document.querySelector('.stats')!.classList.toggle('low', s.hp / game.hp <= 0.3)
  const bars = Math.min(game.hp, 10)
  for (let i = 0; i < bars; i++) {
    const bar = document.createElement('i')
    if (i < s.hp / game.hp * bars) bar.className = 'filled'
    get('meter').append(bar)
  }
  get('items').replaceChildren()
  for (const name of inventory(game, s)) paragraph(get('items'), name)
  get('paths').replaceChildren()
  for (const dir of directions) {
    const link = game.exits[s.at][dir]
    if (!link || (link.door && s.doors[link.door] === 'hidden')) continue
    const closed = link.door && s.doors[link.door] !== 'open'
    const label = closed ? game.doors[link.door!].name : game.places[link.to].name
    const button = commandButton(dir, cap(label))
    const blocked = !closed && link.door ? passageWarning(game, s, link.door) : undefined
    const denied = entryBlock(game, s, link.to)
    const unsafe = !closed && !denied && !guard?.safe && (guard?.at === link.to || guard?.next === link.to)
    button.classList.toggle('unsafe', !!blocked?.risk || unsafe)
    button.disabled = !playing || !!denied || (!!blocked && !blocked.risk)
    if (unsafe) button.title = `The ${game.patrol!.name} will catch you here.`
    if (denied) button.title = denied
    if (blocked) button.title = blocked.message
    if (button.title) button.setAttribute('aria-description', button.title)
    const key = document.createElement('kbd')
    key.textContent = dir[0].toUpperCase()
    button.prepend(key)
    button.setAttribute('aria-label', `Go ${dir}, ${label}`)
    if (link.door && s.doors[link.door] === 'locked') {
      button.insertAdjacentHTML('beforeend', '<svg aria-label="locked"><use href="#lock"/></svg>')
    }
    get('paths').append(button)
  }
  const warning = get('warning')
  warning.hidden = playing && !s.enemy?.mark
  warning.classList.toggle('win', won)
  warning.textContent = result.quit ? 'Session ended' :
    outcomeTitle(game, s) ?? (game.patrol ? 'Incoming strike · Move or fight!' : 'Incoming strike · Move or finish the fight this turn.')
  if (s.question) {
    const refs = scope(game, s)
    const answers = s.question.ids.map((id, i) => commandButton(String(i + 1), cap(refs.find(r => r.id === id)!.name)))
    get('suggestions').replaceChildren(...answers, commandButton('cancel', 'Cancel'))
  } else {
    get('suggestions').replaceChildren(...suggestions().map(c => commandButton(c, cap(c))))
  }
  input.placeholder = !playing ? 'Type restart to play again' : s.question ? 'Which one?' : 'What do you do?'
  log.scrollTop = history.length ? log.scrollHeight : 0
}

function append(lines: Line[]) {
  for (const l of lines) paragraph(log, l.text, l.tone)
}

// Stay on the latest response when a phone rotates or its keyboard changes the viewport.
new ResizeObserver(() => {
  if (history.length) log.scrollTop = log.scrollHeight
}).observe(log)

function begin(next: Adventure, initial = start(next)) {
  game = next
  adventure.classList.toggle('patrolled', !!game.patrol)
  result = initial
  history.length = index = 0
  input.value = ''
  lettering(get('name'), game.title)
  showLibrary(false)
  get('intro').textContent = game.intro
  document.querySelector<HTMLElement>('.stats')!.hidden = !hasCombat(game)
  log.replaceChildren()
  // Keep the objective in the transcript on short screens that hide the intro.
  if (!get('intro').checkVisibility()) paragraph(log, game.intro, 'hint')
  append(result.lines.slice(2))
  status()
}

function submit(command: string) {
  const text = command.trim()
  if (!text) return
  const next = step(game, result.session, text)
  if (next.restarted) {
    begin(game, next)
  } else if (result.quit) {
    paragraph(log, 'Type “restart” to play again.', 'hint')
    log.scrollTop = log.scrollHeight
  } else {
    history.push(text)
    index = history.length
    paragraph(log, `› ${text}`, 'command')
    result = next
    append(result.lines)
    status()
  }
  input.value = ''
  if (matchMedia('(pointer: fine)').matches) input.focus({ preventScroll: true })
}

document.querySelector('form')!.onsubmit = event => {
  event.preventDefault()
  submit(input.value)
}
input.addEventListener('keydown', event => {
  if (!['ArrowUp', 'ArrowDown'].includes(event.key)) return
  event.preventDefault()
  index = Math.max(0, Math.min(history.length, index + (event.key === 'ArrowUp' ? -1 : 1)))
  input.value = history[index] ?? ''
})
get('close').onclick = () => dialog.close()
get('help').onclick = () => showDialog('How to play', library.hidden
  ? [...help(game), 'Use ↑ and ↓ for command history. Clicking an exit or command plays it immediately.']
  : ['Choose an adventure or use Load game to open a JSON file from your device.',
     'Type a command like “look around” or tap a suggested action. Moving, looking and listening each take a turn. Help and inventory are free.',
     'In adventures with quests, type “quests” to review your progress without spending a turn.',
     'Games brings you back here. Choose Resume to return to your current turn. Reloading the page clears your progress.'])
get('restart').onclick = () => {
  if (!result.session.turn || result.quit || result.session.outcome !== 'playing') begin(game)
  else showDialog('Restart this game?', ['Your current run will be lost.'], () => begin(game))
}
function loadFile(json: string) {
  const adventure = load(json)
  setBanner(adventure.banner, json, adventure.deadline?.step)
  begin(adventure)
}

function showLibrary(show: boolean) {
  library.hidden = !show
  adventure.hidden = show
  get('games').hidden = show
  get('restart').hidden = show
  get('resume').hidden = !show || !result
  document.title = show ? systemName : `${game.title} · ${systemName}`
  if (show) {
    if (!get('cards').childElementCount) buildCards()
    get('choose').focus({ preventScroll: true })
  } else if (matchMedia('(pointer: fine)').matches) input.focus({ preventScroll: true })
  window.scrollTo(0, 0)
}

function buildCards() {
  lettering(get('choose'), 'Choose a game')
  for (const json of Object.values(ADVENTURES)) {
    const { title, intro, banner, deadline } = load(json)
    const card = document.createElement('button')
    card.setAttribute('aria-label', `Play ${title}`)
    const image = document.createElement('canvas')
    image.setAttribute('aria-hidden', 'true')
    drawBanner(image, banner)
    const name = document.createElement('strong')
    lettering(name, title)
    const description = document.createElement('span')
    description.textContent = intro
    const bottom = document.createElement('span')
    bottom.className = 'card-footer'
    const play = document.createElement('b')
    play.textContent = 'Play'
    bottom.append(play, deadline ? `${deadline.turns} turns` : 'No time limit')
    card.append(image, name, description, bottom)
    card.onclick = () => {
      if (result?.session.turn && result.session.outcome === 'playing' && !result.quit) {
        showDialog(`Start ${title}?`, [`Your current run of ${game.title} will be lost.`], () => loadFile(json), 'Start game')
      } else loadFile(json)
    }
    get('cards').append(card)
  }
}

get('games').onclick = () => showLibrary(true)
get('resume').onclick = () => showLibrary(false)

get('load').onclick = () => picker.click()
picker.onchange = async () => {
  const file = picker.files?.[0]
  if (!file) return
  picker.value = ''
  try {
    loadFile(await file.text())
  } catch (error) {
    showDialog('Couldn’t load game', [error instanceof Error ? error.message : 'Choose an adventure JSON file.'])
  }
}

for (const word of brand.querySelectorAll('span')) lettering(word, word.textContent, 4)
const initial = adventure.dataset.start
if (initial) loadFile(ADVENTURES[initial])
else showLibrary(true)

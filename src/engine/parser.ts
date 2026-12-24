import type { Adventure, Direction } from './world.ts'
import { usableWeapons, type Ref, type Session } from './scene.ts'
import { clean, phrase } from './phrases.ts'

type Verb = 'move' | 'look' | 'listen' | 'examine' | 'take' | 'takeAll' | 'wear' | 'load' | 'search' | 'open' | 'unlock' |
  'use' | 'activate' | 'attack' | 'start' | 'shoot' | 'saw' | 'punch' | 'wait' | 'help' | 'inventory' | 'cancel' | 'restart' | 'quit'
type Slot = 'noun' | 'other'
type Request = {
  verb: Verb, dir?: Direction, noun?: string, other?: string,
  picks?: Partial<Record<Slot, string>>
}
export type Question = { request: Request, slot: Slot, ids: string[] }
export type Action = { verb: Verb, dir?: Direction, noun?: Ref, other?: Ref }
type Result = Action | { verb: 'quest', id: string } | { verb: 'journal' } | { message: string, question?: Question }

const compass = new Map<string, Direction>()
for (const [dir, words] of Object.entries({
  west: 'w west left', east: 'e east right',
  north: 'n north ahead forward forwards straight', south: 's south back backward backwards',
  up: 'u up upstairs above', down: 'd down downstairs below'
})) {
  for (const word of words.split(' ')) compass.set(word, dir as Direction)
}

function direction(s: string) {
  const words = s.replace(/^(?:to |towards? )?(?:the |my |your )?/, '')
  return compass.get(words.replace(/^(up|down) (?:the )?(?:spiral )?(?:stairs?|staircase|steps)$/, '$1'))
}

// Only a complete movement phrase can cause movement. "look left" is an observation.
function recognise(text: string): Request | undefined {
  const move = text.replace(/^(?:quickly )?(?:go|move|walk|run|head|step|duck|dodge|sidestep|side step|strafe|slip|climb) /, '')
  const dir = direction(move)
  if (dir) return { verb: 'move', dir }
  if (/^(?:climb|ascend|descend)$/.test(text) || /^(?:climb|ascend|descend|take) (?:the )?(?:spiral )?(?:stairs?|staircase|steps)$/.test(text)) {
    return { verb: 'move', dir: text.startsWith('descend') ? 'down' : 'up' }
  }
  const through = /^(?:enter|go into|go to|(?:go |walk |step )?through) (.+)$/.exec(text)
  if (through) return { verb: 'move', noun: through[1] }
  if (/^(?:restart|start over|reset)$/.test(text)) return { verb: 'restart' }
  if (/^(?:quit|q|exit)$/.test(text)) return { verb: 'quit' }
  if (/^(?:help|commands|h)$/.test(text)) return { verb: 'help' }
  if (/^(?:i|inv|inventory|bag)$/.test(text)) return { verb: 'inventory' }
  if (/^(?:wait|z|pass|wait a turn)$/.test(text)) return { verb: 'wait' }
  if (text === 'cancel') return { verb: 'cancel' }
  if (/^(?:listen(?: carefully| closely| out)?|hear)$/.test(text)) return { verb: 'listen' }
  if (/^(?:l|look|look around|survey)(?: (?:the )?(?:room|area))?$/.test(text)) return { verb: 'look' }

  let match = /^(?:look closely(?: at)?|look at|look|inspect|examine|x)(?: (.+))?$/.exec(text)
  if (match) {
    const where = direction(match[1] ?? '')
    if (where) return { verb: 'look', dir: where }
    const subject = clean(match[1] ?? '')
    return { verb: 'examine', noun: /^(?:room|area|around)$/.test(subject) ? undefined : subject }
  }
  match = /^(?:search|check|feel)(?: (.+))?$/.exec(text)
  if (match) {
    const area = clean(match[1] ?? '').replace(/ wall$/, '')
    if (!area || /^(?:room|area|here|around|wall|walls|for secret(?:s| doors?)?)$/.test(area)) return { verb: 'search' }
    const where = direction(area)
    if (where) return { verb: 'search', dir: where }
    return
  }
  match = /^(?:pick up|get|grab|take|collect|catch|snatch) (.+)$/.exec(text) ?? /^pick (.+) up$/.exec(text)
  if (match && /^(?:all|everything)(?: here)?$/.test(match[1])) return { verb: 'takeAll' }
  if (match) return { verb: 'take', noun: match[1] }
  match = /^(?:wear|don|put on|equip) (.+)$/.exec(text) ?? /^put (.+) on$/.exec(text)
  if (match) return { verb: 'wear', noun: match[1] }
  match = /^(?:load|reload)(?: (.+?))?(?: with (?:the )?(?:ammo(?: box)?|ammunition|rounds|bullets))?$/.exec(text)
  if (match) return { verb: 'load', noun: match[1] }
  match = /^open (.+)$/.exec(text)
  if (match) return { verb: 'open', noun: match[1] }
  match = /^unlock (.+?)(?: (?:with|using) (.+))?$/.exec(text)
  if (match) return { verb: 'unlock', noun: match[1], other: match[2] }
  match = /^(?:use|apply|swipe) (.+?)(?: (?:on|against|at) (.+))?$/.exec(text)
  if (match) return { verb: 'use', noun: match[1], other: match[2] }
  match = /^(?:activate|light|ignite|switch on|turn on|power on) (.+)$/.exec(text) ?? /^(?:switch|turn) (.+) on$/.exec(text)
  if (match) return { verb: 'activate', noun: match[1] }
  match = /^(?:start|rev|fire up) (?:up )?(.+)$/.exec(text)
  if (match) return { verb: 'start', noun: match[1] }
  match = /^(?:attack|fight)(?: (?!with |using )(.+?))?(?: (?:with|using) (.+))?$/.exec(text)
  if (match) return { verb: 'attack', noun: match[2], other: match[1] }
  match = /^(?:hit|shoot) (.+?) (?:with|using) (.+)$/.exec(text)
  if (match) return { verb: 'use', noun: match[2], other: match[1] }
  match = /^(?:fire|shoot) (.+?) at (.+)$/.exec(text)
  if (match) return { verb: 'use', noun: match[1], other: match[2] }
  match = /^(?:shoot|fire)(?: (?:at )?(.+))?$/.exec(text)
  if (match) return { verb: 'shoot', noun: match[1] }
  match = /^(?:saw|chainsaw)(?: (.+))?$/.exec(text)
  if (match) return { verb: 'saw', noun: match[1] }
  match = /^(?:punch|hit)(?: (.+))?$/.exec(text)
  if (match) return { verb: 'punch', noun: match[1] }
}

function matches(refs: Ref[], phrase: string, s: Session) {
  const query = clean(phrase)
  if (query === 'it') return refs.filter(r => r.id === s.focus)
  const names = (r: Ref) => [r.name, ...r.aliases ?? []].map(clean)
  const exact = refs.filter(r => names(r).includes(query))
  if (exact.length) return exact
  const words = query.split(' ')
  return refs.filter(r => names(r).some(n => words.every(w => n.split(' ').includes(w))))
}

function role(request: Request, slot: Slot, r: Ref) {
  if (request.verb === 'attack') return slot === 'noun' ? !!r.weapon : r.type === 'enemy'
  if (request.verb === 'start') return r.weapon === 'saw' || r.type === 'fixture'
  if (request.verb === 'activate') return r.type === 'fixture'
  if (request.verb === 'load') return r.weapon === 'gun'
  if (slot === 'other') return request.verb === 'unlock' ? r.type === 'item' : r.type !== 'item'
  switch (request.verb) {
    case 'take': return r.type === 'item' && !r.held
    case 'move': case 'open': case 'unlock': return r.type === 'door'
    case 'wear': return r.type === 'item'
    case 'use': return r.type === 'item' || r.type === 'fixture'
    case 'shoot': case 'saw': case 'punch': return r.type === 'enemy'
    default: return true
  }
}

function ask(request: Request, slot: Slot, choices: Ref[]): Result {
  const names = choices.map((r, i) => `${i + 1}) ${r.name}${r.dir ? ' (' + r.dir + ')' : ''}`)
  const prompt = request.verb === 'attack' && slot === 'noun' ? 'Which weapon?' : 'Which do you mean?'
  return {
    message: `${prompt} ${names.join(' or ')}?`,
    question: { request, slot, ids: choices.map(r => r.id) }
  }
}

// Authors can give a normal command extra whole phrases. Resolve just once,
// then apply the same visibility, inventory and timing checks as typed commands.
function expand(text: string, commands: Adventure['commands']) {
  if (!commands) return
  const query = phrase(text)
  for (const [command, aliases] of Object.entries(commands)) {
    if (aliases.some(alias => phrase(alias) === query)) return clean(command)
  }
}

export function parse(input: string, s: Session, refs: Ref[], g: Adventure): Result {
  const text = input.trim() === '?' ? 'help' : clean(input)
  const command = expand(text, g.places[s.at].commands) ?? expand(text, g.commands) ?? text
  if (/^(?:quests?|journal)$/.test(command) && Object.keys(g.quests).length) return { verb: 'journal' }
  const task = g.questCommands[s.at][phrase(command)]
  if (task) return { verb: 'quest', id: task }
  let request = recognise(command)
  const q = s.question
  if (!request && q) {
    const choices = q.ids.map(id => refs.find(r => r.id === id)!)
    const answers = /^\d+$/.test(text)
      ? choices.filter((_, i) => i + 1 === Number(text))
      : matches(choices, text, s)
    if (answers.length !== 1) return ask(q.request, q.slot, answers.length ? answers : choices)
    request = { ...q.request, picks: { ...q.request.picks, [q.slot]: answers[0].id } }
  }
  if (!request) {
    if (text.split(' or ').length > 1 && text.split(' or ').every(t => direction(t))) {
      return { message: 'Which direction? Choose one.' }
    }
    return { message: 'I didn’t understand that. Type “help” for commands.' }
  }

  const action: Action = { verb: request.verb, dir: request.dir }
  for (const slot of ['noun', 'other'] as const) {
    const phrase = request[slot]
    const picked = request.picks?.[slot]
    if (picked) {
      action[slot] = refs.find(r => r.id === picked)
      continue
    }
    if (!phrase) continue
    let candidates = matches(refs, phrase, s)
    // “Grab it” can refer to a new arrival without stealing “open it” from a door.
    if (clean(phrase) === 'it' && (request.verb === 'take' || request.verb === 'examine')) {
      const arrivals = refs.filter(r => r.arrived)
      if (arrivals.length) candidates = arrivals
    }
    if (!candidates.length) return { message: 'You can’t see that here.' }
    const suitable = candidates.filter(r => role(request, slot, r))
    if (suitable.length) candidates = suitable
    if (candidates.length > 1) return ask(request, slot, candidates)
    action[slot] = candidates[0]
  }
  if (action.verb === 'attack' && !action.noun) {
    const enemy = action.other ?? refs.find(r => r.type === 'enemy')
    if (enemy?.type !== 'enemy') return { message: 'You have no clear target.' }
    const weapons = usableWeapons(s, refs, enemy)
    if (weapons.length > 1) return ask(request, 'noun', weapons)
    action.noun = weapons[0]
  }
  return action
}

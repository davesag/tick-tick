import { directions, type Adventure, type Direction } from './world.ts'
import type { Question } from './parser.ts'

export interface Session {
  turn: number
  at: string
  hp: number
  ammo: number
  items: Record<string, string> // place ID, $held, $worn or $spent
  completed: string[] // quest IDs in completion order
  doors: Record<string, 'hidden' | 'locked' | 'closed' | 'open'>
  enemy?: { at: string, hp: number, mark?: string }
  focus?: string
  question?: Question
  outcome: 'playing' | 'escaped' | 'won' | 'dead' | 'failed'
  ending?: string
}

export type Line = {
  text: string
  tone: 'story' | 'place' | 'sound' | 'danger' | 'success' | 'hint' | 'question'
}
export function line(text: string, tone: Line['tone'] = 'story'): Line {
  return { text, tone }
}

export interface Ref {
  id: string
  name: string
  aliases?: string[]
  type: 'item' | 'door' | 'enemy' | 'fixture' | 'deadline'
  weapon?: 'gun' | 'saw'
  dir?: Direction
  distance: number
  held?: boolean
  arrived?: boolean
  guarded?: boolean
}

export const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)
export const lower = (s: string) => s.charAt(0).toLowerCase() + s.slice(1)
const article = (s: string) => (/^[aeiou]/i.test(s) ? 'an ' : 'a ') + s
const list = new Intl.ListFormat('en', { type: 'conjunction' })
export const rounds = (n: number) => `${n} round${n === 1 ? '' : 's'}`
export const towards = (dir: Direction) => dir === 'up' ? 'above you' : dir === 'down' ? 'below you' : `to the ${dir}`

export function hasCombat(g: Adventure) {
  return !!g.enemy || Object.values(g.items).some(i => i.kind === 'gun' || i.kind === 'saw' || i.kind === 'ammo')
}

export function entryBlock(g: Adventure, s: Session, to: string) {
  const rule = g.places[to].requires
  if (rule && !s.completed.includes(rule.quest)) return rule.blocked
}

export function questBlock(g: Adventure, s: Session, id: string) {
  const task = g.quests[id]
  if (s.completed.includes(id)) return 'You’ve already done that.'
  if (task.after && !s.completed.includes(task.after)) return task.blocked ?? 'You can’t do that yet.'
  if (task.item && s.items[task.item] !== '$held' && s.items[task.item] !== '$worn') {
    return task.blocked ?? `You need to be carrying the ${g.items[task.item].name}.`
  }
}

export function goalBlock(g: Adventure, s: Session) {
  if (typeof g.goal !== 'string' && g.goal.key && s.items[g.goal.key] !== '$held') {
    return g.goal.locked ?? `You need the ${g.items[g.goal.key].name}.`
  }
}

// One step per committed turn. Everyone sees the same next move before acting.
export function patrolStatus(g: Adventure, s: Session) {
  const guard = g.patrol
  if (!guard) return
  const { route, name } = guard
  const passes = 'passes' in guard ? guard.passes : undefined
  const pickup = 'carries' in guard && g.items[guard.carries].at === s.at && !Object.hasOwn(s.items, guard.carries)
  const nearby = pickup || route.includes(s.at) || Object.values(g.exits[s.at]).some(link =>
    route.includes(link.to) && (!link.door || link.to === passes))
  if ('until' in guard) {
    if (s.completed.includes(guard.until)) return
    if (!questBlock(g, s, guard.until)) {
      const at = g.quests[guard.until].at
      return { at, next: at, nearby, label: guard.waiting, safe: true, reachable: false, incoming: false }
    }
  }
  const at = route[s.turn % route.length]
  const next = route[(s.turn + 1) % route.length]
  const resting = 'resting' in guard && at === route[0] && next === at && guard.resting
  const label = resting || `${cap(name)} · ${g.places[at].name} → ${g.places[next].name}`
  return { at, next, nearby, label, safe: false, reachable: pickup && at === passes, incoming: next === s.at }
}

// Derive both rising and falling gauges from the one clock used by all actions.
export function deadlineStatus(g: Adventure, s: Session) {
  if (!g.deadline || (g.deadline.until && s.completed.includes(g.deadline.until))) return
  const { name, turns, step, unit, stages } = g.deadline
  const remaining = turns - s.turn
  const value = (step > 0 ? s.turn : remaining) * Math.abs(step)
  return {
    name, remaining, progress: s.turn / turns, value: `${value} ${unit}`,
    time: remaining === 1 ? 'Last turn' : `${remaining} turns left`,
    stage: stages.findLast(stage => stage.turn <= s.turn)
  }
}

// Check the current prompt, before the action advances the clock.
export function passageWarning(g: Adventure, s: Session, id: string) {
  const { wear, during: rule } = g.doors[id]
  if (wear && s.items[wear] !== '$worn') return { message: `You need to be wearing the ${g.items[wear].name} first.` }
  if (rule && rule.state !== deadlineStatus(g, s)?.stage?.state) return { message: rule.blocked, risk: rule.risk }
}

export function outcomeTitle(g: Adventure, s: Session) {
  if (s.ending) return s.ending
  if (s.outcome === 'escaped') return 'Escaped'
  if (s.outcome === 'won' && typeof g.goal !== 'string') return g.goal.success.title
  if (s.outcome === 'failed' || s.outcome === 'dead') {
    return deadlineStatus(g, s)?.remaining === 0 ? g.deadline!.failure.title : 'You died'
  }
}

function passage(g: Adventure, s: Session, from: string, dir: Direction) {
  const link = g.exits[from][dir]
  if (link && !entryBlock(g, s, link.to) && (!link.door || s.doors[link.door] === 'open')) return link.to
}

// Sound and pursuit can turn corners. Fixed direction order breaks equal-length ties.
export function route(g: Adventure, s: Session, from: string, to: string) {
  const seen = new Set([from])
  const queue: { at: string, first?: Direction, distance: number }[] = [{ at: from, distance: 0 }]
  for (const node of queue) {
    if (node.at === to) return node
    for (const dir of directions) {
      const next = passage(g, s, node.at, dir)
      if (!next || seen.has(next)) continue
      seen.add(next)
      queue.push({ at: next, first: node.first ?? dir, distance: node.distance + 1 })
    }
  }
}

// Rebuild the player's vocabulary from what can actually be seen at this prompt.
export function scope(g: Adventure, s: Session): Ref[] {
  const refs: Ref[] = []
  const visible = new Map<string, { dir?: Direction, distance: number }>([[s.at, { distance: 0 }]])
  for (const dir of directions) {
    const door = g.exits[s.at][dir]?.door
    if (door && s.doors[door] !== 'hidden') {
      const def = g.doors[door]
      const aliases = [dir, ...(def.aliases ?? [])]
      if (s.doors[door] === 'open') aliases.push(g.places[g.exits[s.at][dir]!.to].name)
      refs.push({ type: 'door', id: door, name: def.name, aliases, dir, distance: 0 })
    }
    let at = s.at
    for (let distance = 1; distance <= 2; distance++) {
      const next = passage(g, s, at, dir)
      if (!next) break
      if ((visible.get(next)?.distance ?? Infinity) > distance) visible.set(next, { dir, distance })
      at = next
    }
  }
  for (const [id, at] of Object.entries(s.items)) {
    const where = at === '$held' || at === '$worn' ? { distance: 0, held: true } : visible.get(at)
    if (where) {
      const { name, aliases, kind, at: placement } = g.items[id]
      if (kind === 'fixture') {
        if (at === s.at) refs.push({ type: 'fixture', id, name, aliases, distance: 0 })
        continue
      }
      const arrived = typeof placement !== 'string' && 'turn' in placement && placement.turn === s.turn
      const weapon = kind === 'gun' || kind === 'saw' ? kind : undefined
      refs.push({ type: 'item', id, name, aliases, weapon, arrived, ...where })
    }
  }
  if (g.patrol && 'carries' in g.patrol) {
    const id = g.patrol.carries
    const item = g.items[id]
    if (item.at === s.at && !Object.hasOwn(s.items, id)) {
      const arrived = patrolStatus(g, s)!.reachable
      refs.push({ type: 'item', id, name: item.name, aliases: item.aliases, distance: 0, arrived, guarded: !arrived })
    }
  }
  if (s.enemy && g.enemy) {
    const where = visible.get(s.enemy.at)
    if (where) refs.push({ type: 'enemy', id: '$enemy', name: g.enemy.name, aliases: g.enemy.aliases, ...where })
  }
  if (typeof g.goal !== 'string' && g.goal.at === s.at) {
    refs.push({ type: 'fixture', id: '$goal', name: g.goal.name, aliases: g.goal.aliases, distance: 0 })
  }
  if (g.deadline && deadlineStatus(g, s)) {
    refs.push({ type: 'deadline', id: '$deadline', name: g.deadline.name, aliases: g.deadline.aliases, distance: 0 })
  }
  return refs
}

// The parser and the suggested commands should offer the same usable weapons.
export function usableWeapons(s: Session, refs: Ref[], enemy: Ref) {
  return refs.filter(r => r.held && (
    (r.weapon === 'gun' && s.ammo > 0) || (r.weapon === 'saw' && enemy.distance === 1)
  ))
}

export function hearing(g: Adventure, s: Session, detailed = false) {
  if (!s.enemy) return
  const path = route(g, s, s.at, s.enemy.at)
  if (!path?.first || path.distance > 3) return
  const bearing = `${path.distance === 3 ? 'far' : 'nearby'} ${towards(path.first)}`
  if (detailed && g.enemy?.sound) return `${g.enemy.sound} ${cap(bearing)}.`
  return `You hear ${g.enemy?.cue ?? 'movement'} ${bearing}.`
}

export function inventory(g: Adventure, s: Session) {
  return Object.keys(s.items).filter(id => s.items[id] === '$held' || s.items[id] === '$worn').map(id => {
    const item = g.items[id]
    if (s.items[id] === '$worn') return `${item.name} (worn)`
    return item.kind === 'ammo' ? `${item.name} (${rounds(item.amount)})` : item.name
  })
}

export function detail(g: Adventure, s: Session, ref: Ref): string {
  const name = cap(ref.name)
  if (ref.type === 'door') {
    const door = g.doors[ref.id]
    if (s.doors[ref.id] === 'locked' && door.locked) return door.locked
    return `${name} — ${s.doors[ref.id]}, ${towards(ref.dir!)}.`
  }
  if (ref.type === 'enemy') return `${name} — ${s.enemy!.hp} HP, ${bearing(ref)}.`
  if (ref.id === '$goal') return goalBlock(g, s) ?? `${name} — ready. Try “activate ${ref.name}”.`
  if (ref.type === 'deadline') {
    const clock = deadlineStatus(g, s)!
    return `${name} — ${clock.value}. ${clock.stage?.text ?? ''}`.trim()
  }
  const obj = g.items[ref.id]
  if (ref.guarded) return `The ${ref.name} is on the ${g.patrol!.name}’s belt. Wait for them to pass.`
  switch (obj.kind) {
    case 'wearable': return s.items[ref.id] === '$worn' ? obj.worn : obj.text
    case 'prop': case 'fixture': return obj.text
    case 'gun': return `${name} — ${rounds(ref.held ? s.ammo : obj.rounds)} loaded, ${obj.damage} damage per shot.`
    case 'ammo': return `${name} — contains ${rounds(obj.amount)}.`
    case 'heal': return `${name} — restores up to ${obj.amount} HP.`
    case 'saw': return `${name} — ${obj.damage} damage at close range.`
    case 'key': return obj.text ?? `${name} — use it on a matching lock.`
  }
}

export function bearing(ref: Ref) {
  return `${ref.distance === 1 ? 'one step' : 'two steps'} ${ref.dir}`
}

export function view(g: Adventure, s: Session, only?: Direction): Line[] {
  const refs = scope(g, s)
  const room = g.places[s.at]
  const lines: Line[] = []
  if (!only) {
    const change = s.completed.findLast(id => g.quests[id].at === s.at && g.quests[id].roomText)
    const text = change ? g.quests[change].roomText : room.text
    if (text) lines.push(line(text))
    const fixture = refs.find(r => r.id === '$goal')
    if (fixture) lines.push(line(detail(g, s, fixture), 'hint'))
    const here = refs.filter(r => r.type === 'item' && !r.distance && !r.held && !r.guarded)
    if (here.length) lines.push(line(`Within reach, you see ${list.format(here.map(r => article(r.name)))}.`))
  }
  const ways: string[] = []
  for (const dir of directions) {
    if (only && dir !== only) continue
    const link = g.exits[s.at][dir]
    if (!link || (link.door && s.doors[link.door] === 'hidden')) continue
    if (link.door && s.doors[link.door] !== 'open') {
      ways.push(`${cap(dir)}, the ${g.doors[link.door].name} is ${s.doors[link.door]}.`)
      continue
    }
    const blocked = entryBlock(g, s, link.to)
    if (blocked) {
      ways.push(`${cap(dir)} — ${blocked}`)
      continue
    }
    const objects = refs.filter(r => r.type === 'item' && r.dir === dir)
    const nearby = objects.filter(r => r.distance === 1).map(r => article(r.name))
    const beyond = objects.filter(r => r.distance === 2).map(r => article(r.name))
    const place = lower(g.places[link.to].name)
    if (link.door) {
      ways.push(passageWarning(g, s, link.door)?.message ?? `The open ${g.doors[link.door].name} leads ${dir} to the ${place}.`)
    }
    if (nearby.length) {
      ways.push(`${cap(towards(dir))}, you see ${list.format(nearby)} by the ${place}.`)
    } else if (!link.door) {
      ways.push(`The ${place} lies ${towards(dir)}.`)
    }
    if (beyond.length) ways.push(`Beyond it, you see ${list.format(beyond)}.`)
  }
  if (ways.length) lines.push(line(ways.join(' ')))
  else if (only) lines.push(line(`You see no way ${only}.`))
  const enemy = refs.find(r => r.type === 'enemy')
  if (enemy && (!only || only === enemy.dir)) lines.push(line(`The ${enemy.name} is ${bearing(enemy)}.`, 'danger'))
  if (!lines.length) lines.push(line('There is nothing in sight.'))
  return lines
}

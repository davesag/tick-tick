import { z } from 'zod'
import { phrase } from './phrases.ts'

export const directions = ['north', 'east', 'south', 'west', 'up', 'down'] as const
export const banners = ['harbour', 'lighthouse', 'asteroid-mine', 'noir-city', 'tropical-island', 'tiger-adventure'] as const
export type Banner = typeof banners[number]
export type Direction = typeof directions[number]
const reverse = { north: 'south', east: 'west', south: 'north', west: 'east', up: 'down', down: 'up' } as const

const label = z.string().trim().min(1).regex(/^[^\u0000-\u001f\u007f]+$/, 'Use a single line of text')
const id = z.string().regex(/^[a-z][a-z0-9_-]*$/, 'Use a lowercase ID')
const positive = z.int().positive()
const named = { name: label, aliases: z.array(label).optional() }
const located = { ...named, at: id }
const ending = z.strictObject({ title: label, text: label })
const door = z.strictObject({
  ...named, to: id, key: id.optional(), hidden: z.boolean().optional(),
  locked: label.optional(), unlocked: label.optional(), opened: label.optional(),
  wear: id.optional(),
  during: z.strictObject({ state: label, blocked: label, risk: ending.optional() }).optional()
})
const exit = z.union([id, door]).optional()
const commands = z.record(label, z.array(label).min(1)).optional()
const place = z.strictObject({
  name: label, text: label.optional(), commands,
  requires: z.strictObject({ quest: id, blocked: label }).optional(),
  north: exit, east: exit, south: exit, west: exit, up: exit, down: exit
})
const quest = z.strictObject({
  at: id, command: label, after: id.optional(), item: id.optional(), consume: z.boolean().optional(),
  blocked: label.optional(), text: label, roomText: label.optional()
})
const goal = z.union([id, z.strictObject({ ...located, key: id.optional(), locked: label.optional(), success: ending })])
const deadline = z.strictObject({
  until: id.optional(),
  ...named, turns: positive, step: z.int().refine(n => n !== 0, 'Use a non-zero change per turn'), unit: label,
  stages: z.array(z.strictObject({
    turn: z.int().nonnegative(), text: label, sound: label.optional(), state: label.optional()
  })).default([]),
  fatal: z.boolean().default(false), failure: ending.extend({ at: id.optional() })
})
const passing = z.strictObject({ turn: positive, duration: positive, arrival: label, departure: label })
const placed = { ...named, at: z.union([id, passing, z.strictObject({ quest: id })]), hidden: label.optional() }
const item = z.discriminatedUnion('kind', [
  z.strictObject({ ...placed, at: id, kind: z.literal('fixture'), text: label }),
  z.strictObject({ ...placed, kind: z.literal('prop'), text: label }),
  z.strictObject({ ...placed, kind: z.literal('wearable'), text: label, worn: label }),
  z.strictObject({ ...placed, kind: z.literal('gun'), rounds: z.int().nonnegative(), damage: positive }),
  z.strictObject({ ...placed, kind: z.literal('saw'), damage: positive }),
  z.strictObject({ ...placed, kind: z.literal('key'), text: label.optional() }),
  z.strictObject({ ...placed, kind: z.literal('ammo'), amount: positive }),
  z.strictObject({ ...placed, kind: z.literal('heal'), amount: positive })
])
const patrol = { name: label, route: z.array(id).min(2), caught: ending }
const schema = z.strictObject({
  version: z.literal(1), title: label, intro: label, hp: positive, start: id, goal,
  deadline: deadline.optional(),
  banner: z.enum(banners).default('harbour'),
  commands,
  places: z.record(id, place), items: z.record(id, item).default({}),
  quests: z.record(id, quest).default({}),
  patrol: z.union([
    z.strictObject({ ...patrol, carries: id, passes: id, passing: label, stolen: label }),
    z.strictObject({ ...patrol, until: id, resting: label.optional(), waiting: label })
  ]).optional(),
  enemy: z.strictObject({
    ...located, hp: positive, damage: positive, cue: label.optional(), sound: label.optional(),
    warning: label.optional(), miss: label.optional(), death: label.optional(), stationary: z.boolean().optional()
  }).optional()
})

export type Item = z.infer<typeof item>
export type Link = { to: string, door?: string }
type Exits = Partial<Record<Direction, Link>>
export type Adventure = z.infer<typeof schema> & {
  exits: Record<string, Exits>
  doors: Record<string, z.infer<typeof door>>
  questCommands: Record<string, Record<string, string>>
}

function freeze<T extends object>(value: T): T {
  for (const part of Object.values(value)) {
    if (part && typeof part === 'object' && !Object.isFrozen(part)) freeze(part)
  }
  return Object.freeze(value)
}

/** Parse an adventure once. Sessions share the map but never its mutable state. */
export function load(json: string): Adventure {
  const parsed = schema.safeParse(JSON.parse(json))
  if (!parsed.success) {
    throw new Error(parsed.error.issues.map(i => `${i.path.join('.') || 'game'} — ${i.message}`).join('\n'))
  }
  const game = parsed.data
  const exits: Adventure['exits'] = Object.fromEntries(Object.keys(game.places).map(p => [p, {}]))
  const doors: Adventure['doors'] = {}
  const questCommands: Adventure['questCommands'] = Object.fromEntries(Object.keys(game.places).map(p => [p, Object.create(null)]))
  function checkPlace(at: string, field: string) {
    if (!Object.hasOwn(game.places, at)) throw new Error(`${field} — unknown place "${at}"`)
  }
  function checkQuest(key: string, field: string) {
    if (!Object.hasOwn(game.quests, key)) throw new Error(`${field} — unknown quest "${key}"`)
  }
  checkPlace(game.start, 'start')
  if (typeof game.goal === 'string') checkPlace(game.goal, 'goal')
  else {
    checkPlace(game.goal.at, 'goal.at')
    if (game.goal.key && game.items[game.goal.key]?.kind !== 'key') throw new Error('goal.key — expected a key item')
  }
  if (game.start === game.goal) throw new Error('goal — choose a place other than the start')
  if (game.deadline) {
    const { turns, stages, failure } = game.deadline
    if (game.deadline.until) checkQuest(game.deadline.until, 'deadline.until')
    if (failure.at) checkPlace(failure.at, 'deadline.failure.at')
    for (const [i, stage] of stages.entries()) {
      if (stage.turn >= turns || (i > 0 && stage.turn <= stages[i - 1].turn)) {
        throw new Error(`deadline.stages.${i}.turn — use increasing turn numbers before turn ${turns}`)
      }
    }
  }
  if (game.enemy) {
    checkPlace(game.enemy.at, 'enemy.at')
    if (game.enemy.at === game.start) throw new Error('enemy.at — occupied by player')
  }
  for (const [key, obj] of Object.entries(game.items)) {
    if (typeof obj.at === 'string') checkPlace(obj.at, `items.${key}.at`)
    else if (obj.hidden) throw new Error(`items.${key}.hidden — a hidden item needs a fixed place`)
    else if ('quest' in obj.at) checkQuest(obj.at.quest, `items.${key}.at.quest`)
    else if (game.deadline && !game.deadline.until && obj.at.turn >= game.deadline.turns) {
      throw new Error(`items.${key}.at.turn — choose a turn before the deadline`)
    }
  }
  for (const [key, task] of Object.entries(game.quests)) {
    const field = `quests.${key}`
    checkPlace(task.at, field + '.at')
    const command = phrase(task.command)
    if (!command || /^(?:quests?|journal|help|restart|quit|inventory|cancel)$/.test(command) || questCommands[task.at][command]) {
      throw new Error(`${field}.command — choose a distinct action in this place`)
    }
    questCommands[task.at][command] = key
    if (task.after) checkQuest(task.after, field + '.after')
    if (task.item && (!Object.hasOwn(game.items, task.item) || game.items[task.item].kind === 'fixture')) {
      throw new Error(`${field}.item — expected a portable item`)
    }
    if (task.consume && !task.item) throw new Error(`${field}.consume — specify an item to consume`)
  }
  // An item awarded by a quest is a prerequisite just like an explicit "after".
  const visiting = new Set<string>()
  const checked = new Set<string>()
  function checkOrder(key: string, field: string) {
    if (checked.has(key)) return
    if (visiting.has(key)) throw new Error(`${field} — circular quest dependency`)
    visiting.add(key)
    const task = game.quests[key]
    if (task.after) checkOrder(task.after, `quests.${key}.after`)
    if (task.item) {
      const source = game.items[task.item].at
      if (typeof source !== 'string' && 'quest' in source) checkOrder(source.quest, `quests.${key}.item`)
    }
    visiting.delete(key)
    checked.add(key)
  }
  for (const key of Object.keys(game.quests)) checkOrder(key, `quests.${key}`)
  for (const [from, room] of Object.entries(game.places)) {
    if (room.requires) checkQuest(room.requires.quest, `places.${from}.requires.quest`)
    for (const dir of directions) {
      const dest = room[dir]
      if (!dest) continue
      const field = `places.${from}.${dir}`
      const to = typeof dest === 'string' ? dest : dest.to
      checkPlace(to, typeof dest === 'string' ? field : field + '.to')
      if (to === from || exits[from][dir] || exits[to][reverse[dir]]) {
        throw new Error(`${field} — conflicting route. Declare each passage once.`)
      }
      const link: Link = { to }
      if (typeof dest !== 'string') {
        if (dest.key && game.items[dest.key]?.kind !== 'key') {
          throw new Error(`${field}.key — expected a key item, got "${dest.key}"`)
        }
        if (dest.wear && game.items[dest.wear]?.kind !== 'wearable') {
          throw new Error(`${field}.wear — expected a wearable item, got "${dest.wear}"`)
        }
        if (dest.during && !game.deadline?.stages.some(stage => stage.state === dest.during?.state)) {
          throw new Error(`${field}.during.state — no matching deadline stage`)
        }
        link.door = `${from}.${dir}`
        doors[link.door] = dest
      }
      exits[from][dir] = link
      exits[to][reverse[dir]] = { ...link, to: from }
    }
  }
  if (game.patrol) {
    const { route } = game.patrol
    route.forEach((at, i) => checkPlace(at, `patrol.route.${i}`))
    if (route[0] === game.start) throw new Error('patrol.route.0 — occupied by player')
    if ('until' in game.patrol) {
      checkQuest(game.patrol.until, 'patrol.until')
      const task = game.quests[game.patrol.until]
      if (!task.item || !route.includes(task.at)) throw new Error('patrol.until — choose an item quest on the route')
    } else {
      const { passes, carries } = game.patrol
      const item = game.items[carries]
      if (!item || item.kind === 'fixture' || typeof item.at !== 'string' || item.hidden) {
        throw new Error('patrol.carries — choose a fixed item without a hidden message')
      }
      if (!route.includes(passes) || !Object.values(exits[item.at]).some(link => link.to === passes)) {
        throw new Error('patrol.passes — the guard must pass beside the pickup location')
      }
    }
    for (const [i, at] of route.entries()) {
      const next = route[(i + 1) % route.length]
      if (at !== next && !Object.values(exits[at]).some(link => link.to === next && !link.door)) {
        throw new Error(`patrol.route.${i} — no clear passage from "${at}" to "${next}"`)
      }
    }
  }
  return freeze({ ...game, exits, doors, questCommands })
}

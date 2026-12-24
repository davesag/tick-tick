import { directions, type Adventure } from './world.ts'
import { parse, type Action } from './parser.ts'
import { loadStatus, pickUp, withinReach } from './pickup.ts'
import {
  bearing, cap, deadlineStatus, detail, entryBlock, goalBlock, hasCombat, hearing, inventory, line, lower,
  passageWarning, patrolStatus, questBlock, rounds, route, scope, towards, view,
  type Line, type Ref, type Session
} from './scene.ts'

export { load, type Adventure } from './world.ts'
export { inventory, type Session, type Line } from './scene.ts'

export interface Result {
  session: Session
  lines: Line[]
  advanced: boolean
  restarted?: boolean
  quit?: boolean
}

export function help(g: Adventure) {
  const tips = [
    'Move with north, east, south, west, up or down (n, e, s, w, u, d). Try “go upstairs” or “duck left”.',
    'Look around, look left, listen, examine an object or search a wall. Each takes one turn.',
    'Take an item by name or “take all” within reach in one turn.',
    'Unlock a door with a key, open it, then move through. Use “it” for your last target.'
  ]
  if (typeof g.goal !== 'string') tips.push(`In the ${lower(g.places[g.goal.at].name)}, try “activate ${g.goal.name}”.`)
  if (g.patrol) {
    tips.push(`Avoid both places shown on the patrol display. Wait off the route to let the ${g.patrol.name} pass.`)
    if ('until' in g.patrol) tips.push(`When the ${g.patrol.name} is waiting for an item, you can approach safely to complete the quest.`)
  }
  if (Object.keys(g.quests).length) tips.push('Follow clues in each place. Completing a quest takes one turn. Type “quests” to review completed actions and the latest success message for free.')
  if (Object.values(g.items).some(i => i.kind === 'wearable')) tips.push('Take clothing first, then put it on with “wear” and its name.')
  if (hasCombat(g)) tips.push(
    'Ammo loads automatically. Type “reload” to check for free.',
    'Fight or attack with an available weapon. If several work, choose one. Unarmed, you punch.',
    Object.values(g.items).some(i => i.kind === 'saw')
      ? 'Try “shoot”, “start chainsaw” or “attack with chainsaw”. Move to dodge a warned strike.'
      : 'Try “shoot” or “punch”. Move to dodge a warned strike.'
  )
  if (g.deadline) tips.push(g.deadline.until
    ? `Finish the timed quest by turn ${g.deadline.turns} to stop the countdown. Then keep playing to reach your goal.`
    : `You have ${g.deadline.turns} turns in total. You can still win on the last turn.`)
  tips.push('Wait lets a turn pass. Inventory (i), help (?) and clarifications are free. Use cancel, restart or quit at any time.')
  return tips
}

export function start(g: Adventure): Result {
  const s: Session = {
    turn: 0, at: g.start, hp: g.hp, ammo: 0, outcome: 'playing',
    items: {}, doors: {}, completed: []
  }
  const carried = g.patrol && 'carries' in g.patrol ? g.patrol.carries : undefined
  for (const [id, item] of Object.entries(g.items)) {
    if (typeof item.at === 'string' && !item.hidden && id !== carried) s.items[id] = item.at
  }
  for (const [id, door] of Object.entries(g.doors)) {
    s.doors[id] = door.hidden ? 'hidden' : door.key ? 'locked' : 'closed'
  }
  if (g.enemy) s.enemy = { at: g.enemy.at, hp: g.enemy.hp }
  const lines = [line(g.intro), line(g.places[s.at].name, 'place'), ...view(g, s)]
  const sound = hearing(g, s)
  if (sound) lines.push(line(sound, 'sound'))
  const opening = deadlineStatus(g, s)?.stage
  if (opening) lines.push(line(opening.text))
  patrolCue(g, s, lines)
  return { session: s, lines, advanced: false }
}

// A string is a refusal. Only a successful action commits the draft and spends a turn.
type Effect = { lines: Line[], focus?: string, won?: boolean, failure?: { title: string, text: string } } | string
const done = (message: string, focus?: string): Effect => ({ lines: [line(message)], focus })

function completeQuest(g: Adventure, s: Session, id: string): Effect {
  const blocked = questBlock(g, s, id)
  if (blocked) return blocked
  const task = g.quests[id]
  s.completed.push(id)
  if (task.item && task.consume) s.items[task.item] = '$spent'
  const lines = [line(task.text, 'success')]
  const rewards = Object.entries(g.items)
    .filter(([, { at }]) => typeof at !== 'string' && 'quest' in at && at.quest === id)
    .map(([id, item]) => ({ id, name: item.name }))
  if (!rewards.length) return { lines }
  const result = pickUp(g, s, rewards)
  if (typeof result === 'string') return result
  return { lines: [...lines, ...result.lines], focus: result.focus }
}

function unlock(g: Adventure, s: Session, door: Ref | undefined, key?: Ref): Effect {
  if (door?.type !== 'door') return 'Which door do you want to unlock?'
  if (s.doors[door.id] !== 'locked') return `The ${door.name} is already unlocked.`
  const def = g.doors[door.id]
  const required = def.key!
  if (key && key.id !== required) return `The ${key.name} doesn’t fit this lock.`
  if (s.items[required] !== '$held') return def.locked ?? 'You need to be carrying the matching key.'
  s.doors[door.id] = 'closed'
  return done(def.unlocked ?? `You unlock the ${door.name}. It’s still closed.`, door.id)
}

function attack(g: Adventure, s: Session, refs: Ref[], kind: 'gun' | 'saw' | 'punch', target?: Ref, tool?: Ref): Effect {
  const enemy = target ?? refs.find(r => r.type === 'enemy')
  if (enemy?.type !== 'enemy' || !s.enemy || !g.enemy) return 'You have no clear target.'
  if (kind !== 'gun' && enemy.distance > 1) return 'Too far away. Get within one step.'
  let damage = 1
  let hit = `You punch the ${enemy.name} for 1 damage.`
  if (kind !== 'punch') {
    const weapons = refs.filter(r => r.held && g.items[r.id].kind === kind)
    if (!tool && weapons.length > 1) return 'Which weapon? Try “use weapon on target” with its name.'
    const weapon = tool ?? weapons[0]
    if (!weapon?.held) return `You’re not carrying a ${kind === 'gun' ? 'gun' : 'chainsaw'}.`
    const obj = g.items[weapon.id]
    if (obj.kind !== 'gun' && obj.kind !== 'saw') return 'That is not a weapon.'
    damage = obj.damage
    if (kind === 'gun') {
      if (!s.ammo) return 'Click. You’re out of ammunition.'
      s.ammo--
      hit = `You shoot the ${enemy.name} for ${damage} damage. ${s.ammo ? rounds(s.ammo) + ' left.' : 'The ' + weapon.name + ' clicks empty.'}`
    } else {
      hit = `The ${weapon.name} bites into the ${enemy.name}.`
    }
  }
  s.enemy.hp -= damage
  if (s.enemy.hp > 0) return done(hit, enemy.id)
  delete s.enemy
  return { lines: [line(hit), line(g.enemy.death ?? `The ${enemy.name} falls silent.`, 'success')], focus: enemy.id }
}

function act(g: Adventure, s: Session, a: Action, refs: Ref[]): Effect {
  const { noun, other, dir } = a
  if (noun?.type === 'fixture' && !other && (a.verb === 'activate' || a.verb === 'use' || a.verb === 'start')) {
    if (noun.id === '$goal' && typeof g.goal !== 'string') {
      return goalBlock(g, s) ?? { lines: [line(g.goal.success.text, 'success')], won: true }
    }
    return done(detail(g, s, noun), noun.id)
  }
  switch (a.verb) {
    case 'move': {
      const heading = dir ?? (noun?.type === 'door' ? noun.dir : undefined)
      if (!heading) return 'You can’t go through that.'
      const link = g.exits[s.at][heading]
      if (!link || (link.door && s.doors[link.door] === 'hidden')) return `You see no way ${heading}.`
      if (link.door && s.doors[link.door] !== 'open') {
        const door = g.doors[link.door]
        if (s.doors[link.door] === 'locked' && door.locked) return door.locked
        return `The ${door.name} is ${s.doors[link.door]}.`
      }
      const blocked = link.door && passageWarning(g, s, link.door)
      if (blocked) return blocked.risk ? { lines: [], failure: blocked.risk } : blocked.message
      const denied = entryBlock(g, s, link.to)
      if (denied) return denied
      if (s.enemy?.at === link.to) return `The ${g.enemy!.name} blocks your path.`
      s.at = link.to
      const room = g.places[s.at]
      const lines = [line(`${cap(heading)} → ${room.name}`, 'place')]
      if (s.at === g.goal) {
        if (room.text) lines.push(line(room.text))
      } else {
        lines.push(...view(g, s))
      }
      return { lines }
    }
    case 'look': return { lines: view(g, s, dir) }
    case 'listen': {
      const guard = patrolStatus(g, s)
      if (guard?.nearby) {
        if (guard.safe || guard.at === guard.next) return { lines: [line(guard.label, 'sound')] }
        const text = `Footsteps in the ${lower(g.places[guard.at].name)}, heading for the ${lower(g.places[guard.next].name)}.`
        return { lines: [line(text, 'sound')] }
      }
      const sound = hearing(g, s, true) ?? deadlineStatus(g, s)?.stage?.sound
      return { lines: [line(sound ?? 'You hear nothing nearby.', 'sound')] }
    }
    case 'examine': {
      if (noun) return done(detail(g, s, noun), noun.id)
      const local = refs.filter(r => !r.distance && !r.held)
      return done(local.map(r => detail(g, s, r)).join(' ') || 'Nothing here catches your eye.')
    }
    case 'search': {
      const found: Line[] = []
      let focus: string | undefined
      if (!dir) {
        for (const [id, item] of Object.entries(g.items)) {
          if (!item.hidden || item.at !== s.at || Object.hasOwn(s.items, id)) continue
          s.items[id] = s.at
          focus = id
          found.push(line(item.hidden, 'success'))
        }
      }
      for (const d of directions) {
        if (dir && dir !== d) continue
        const id = g.exits[s.at][d]?.door
        if (!id || s.doors[id] !== 'hidden') continue
        const door = g.doors[id]
        focus = id
        s.doors[id] = door.key ? 'locked' : 'closed'
        const where = d === 'up' || d === 'down' ? towards(d) : `in the ${d} wall`
        found.push(line(`You find a concealed ${door.name} ${where}. It’s ${s.doors[id]}.`, 'success'))
      }
      return found.length ? { lines: found, focus: found.length === 1 ? focus : undefined } : done('You search carefully but find nothing new.')
    }
    case 'takeAll': {
      const items = refs.filter(withinReach)
      const guarded = refs.find(r => r.guarded)
      if (!items.length && guarded) return detail(g, s, guarded)
      return pickUp(g, s, items)
    }
    case 'take': {
      if (noun?.type !== 'item') return 'You can’t pick that up.'
      if (noun.held) return `You already have the ${noun.name}.`
      if (noun.guarded) return detail(g, s, noun)
      if (noun.distance) return `It’s at the ${lower(g.places[s.items[noun.id]].name)}. Try ${noun.dir}.`
      return pickUp(g, s, [noun])
    }
    case 'open': {
      if (noun?.type !== 'door') return 'You can’t open that.'
      const door = g.doors[noun.id]
      if (s.doors[noun.id] === 'locked') return door.locked ?? `The ${noun.name} is locked. Try unlocking it first.`
      if (s.doors[noun.id] === 'open') return `The ${noun.name} is already open.`
      s.doors[noun.id] = 'open'
      const to = g.exits[s.at][noun.dir!]!.to
      return done(door.opened ?? `You open the ${noun.name}. The ${lower(g.places[to].name)} lies ${towards(noun.dir!)}.`, noun.id)
    }
    case 'unlock': return unlock(g, s, noun, other)
    case 'activate': return 'You can’t activate that.'
    case 'start':
      if (noun?.weapon !== 'saw') return 'You can’t start that.'
      if (!noun.held) return `Pick up the ${noun.name} first.`
      return attack(g, s, refs, 'saw', undefined, noun)
    case 'attack':
      if (!noun) return attack(g, s, refs, 'punch', other)
      if (!noun.weapon) return `The ${noun.name} isn’t a weapon.`
      return attack(g, s, refs, noun.weapon, other, noun)
    case 'wear': case 'use': {
      if (noun?.type !== 'item' || !noun.held) return 'Pick it up first.'
      const obj = g.items[noun.id]
      if (obj.kind === 'wearable' && !other) {
        if (s.items[noun.id] === '$worn') return `You’re already wearing the ${noun.name}.`
        s.items[noun.id] = '$worn'
        return done(obj.worn, noun.id)
      }
      if (a.verb === 'wear') return 'You can’t wear that.'
      if (obj.kind === 'prop') return obj.text
      if (obj.kind === 'gun' || obj.kind === 'saw') return attack(g, s, refs, obj.kind, other, noun)
      if (obj.kind === 'key') {
        const doors = refs.filter(r => r.type === 'door')
        return unlock(g, s, other ?? (doors.length === 1 ? doors[0] : undefined), noun)
      }
      if (obj.kind !== 'heal' || other) return 'You can’t use that this way.'
      if (s.hp === g.hp) return 'You’re already at full health.'
      const restored = Math.min(obj.amount, g.hp - s.hp)
      s.hp += restored
      s.items[noun.id] = '$spent'
      return done(`You use the ${noun.name} and recover ${restored} HP.`, noun.id)
    }
    case 'shoot':
      if (noun?.type === 'item' && g.items[noun.id].kind === 'gun') return attack(g, s, refs, 'gun', undefined, noun)
      return attack(g, s, refs, 'gun', noun)
    case 'saw': case 'punch': return attack(g, s, refs, a.verb, noun)
    case 'wait': return done('You wait.')
    default: return 'That action is unavailable.'
  }
}

// Passing items arrive where the player is, then stay in that room until taken or lost.
function passingItems(g: Adventure, s: Session, lines: Line[]) {
  for (const [id, { at }] of Object.entries(g.items)) {
    if (typeof at === 'string' || !('turn' in at)) continue
    if (s.turn === at.turn) {
      s.items[id] = s.at
      lines.push(line(at.arrival))
    } else if (s.turn === at.turn + at.duration && Object.hasOwn(g.places, s.items[id])) {
      if (s.items[id] === s.at) lines.push(line(at.departure))
      delete s.items[id]
    }
  }
}

function patrolCue(g: Adventure, s: Session, lines: Line[]) {
  const guard = patrolStatus(g, s)
  if (!guard || !g.patrol) return
  if (guard.reachable && 'passing' in g.patrol) lines.push(line(g.patrol.passing, 'success'))
  if (guard.incoming) lines.push(line(`The ${g.patrol.name} is coming here next turn. Move now!`, 'danger'))
}

function respond(g: Adventure, s: Session, lines: Line[]) {
  const foe = s.enemy
  const def = g.enemy
  if (!foe || !def) return
  if (foe.mark) {
    if (foe.mark === s.at) {
      s.hp = Math.max(0, s.hp - def.damage)
      lines.push(line(`The ${def.name} hits you for ${def.damage} damage. ${s.hp} HP left.`, 'danger'))
    } else {
      lines.push(line(def.miss ?? 'The strike misses you.', 'success'))
    }
    delete foe.mark
    return
  }
  const path = route(g, s, foe.at, s.at)
  if (!path?.first) return
  if (def.stationary && path.distance > 1) return
  if (path.distance > 1) {
    foe.at = g.exits[foe.at][path.first]!.to
    const visible = scope(g, s).find(r => r.type === 'enemy')
    if (visible) lines.push(line(`The ${def.name} reaches the ${lower(g.places[foe.at].name)}, ${bearing(visible)}.`, 'danger'))
  }
  if (path.distance <= 2) {
    foe.mark = s.at
    lines.push(line(`${def.warning ?? 'It draws back.'} The ${def.name} will strike the ${lower(g.places[s.at].name)} next turn.`, 'danger'))
  }
}

export function step(g: Adventure, previous: Session, input: string): Result {
  const s = structuredClone(previous)
  const refs = scope(g, s)
  const action = parse(input, s, refs, g)
  delete s.question
  const free = (...lines: Line[]): Result => ({ session: s, lines, advanced: false })
  if ('message' in action) {
    if (action.question) s.question = action.question
    return free(line(action.message, action.question ? 'question' : 'hint'))
  }
  if (action.verb === 'restart') return { ...start(g), restarted: true }
  if (action.verb === 'quit') return { ...free(line('Session ended.')), quit: true }
  if (action.verb === 'help') return free(...help(g).map(t => line(t, 'hint')))
  if (action.verb === 'journal') {
    const log = s.completed.map(id => line(`✓ ${cap(g.quests[id].command)}`, 'success'))
    const last = s.completed.at(-1)
    return free(line(g.intro, 'hint'), ...log, ...(last ? [line(g.quests[last].text)] : []))
  }
  if (action.verb === 'cancel') return free(line('Cancelled.', 'hint'))
  if (action.verb === 'load') return free(line(loadStatus(s, refs, action.noun)))
  if (action.verb === 'inventory') {
    const stats = hasCombat(g) ? ` ${rounds(s.ammo)} loaded. ${s.hp}/${g.hp} HP.` : ''
    return free(line(`Carrying ${inventory(g, s).join(', ') || 'nothing'}.${stats}`))
  }
  if (s.outcome !== 'playing') return free(line('Type “restart” to play again or “quit” to finish.', 'hint'))

  const result = action.verb === 'quest' ? completeQuest(g, s, action.id) : act(g, s, action, refs)
  if (typeof result === 'string') return free(line(result, 'hint'))
  const { lines, focus } = result
  if (focus) s.focus = focus
  s.turn++
  // The guard sees someone who enters their room, swaps places or stays in their path.
  const guard = patrolStatus(g, previous)
  const caught = guard && !guard.safe && (guard.at === s.at || guard.next === s.at)
  const failure = result.failure ?? (caught ? g.patrol?.caught : undefined)
  // The player gets the full final turn. Resolve just one ending before any enemy response.
  if (failure) {
    s.outcome = 'failed'
    s.ending = failure.title
    lines.push(line(failure.text, 'danger'), line('Type “restart” to try again.', 'hint'))
  } else if (s.at === g.goal) {
    s.outcome = 'escaped'
    const health = hasCombat(g) ? ` with ${s.hp} HP` : ''
    lines.push(line(`You escaped in ${s.turn} turns${health}. Play again with “restart”.`, 'success'))
  } else if (result.won && typeof g.goal !== 'string') {
    s.outcome = 'won'
    lines.push(line(`${g.goal.success.title} in ${s.turn} turns. Play again with “restart”.`, 'success'))
  } else if (g.deadline && deadlineStatus(g, s)?.remaining === 0) {
    s.outcome = g.deadline.fatal ? 'dead' : 'failed'
    if (g.deadline.fatal) s.hp = 0
    const { at, text } = g.deadline.failure
    if (at) {
      s.at = at
      lines.push(line(g.places[at].name, 'place'))
    }
    lines.push(line(text, 'danger'), line('Type “restart” to try again.', 'hint'))
  } else {
    respond(g, s, lines)
    if (!s.hp) {
      s.outcome = 'dead'
      lines.push(line('You died. Type “restart” to try again.', 'danger'))
    } else {
      const sound = hearing(g, s)
      if (sound && sound !== hearing(g, previous) && !scope(g, s).some(r => r.type === 'enemy')) {
        lines.push(line(sound, 'sound'))
      }
      const clock = deadlineStatus(g, s)
      if (clock?.stage?.turn === s.turn) lines.push(line(clock.stage.text, clock.remaining <= 3 ? 'danger' : 'place'))
      passingItems(g, s, lines)
      patrolCue(g, s, lines)
    }
  }
  return { session: s, lines, advanced: true }
}

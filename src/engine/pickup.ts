import type { Adventure, Item } from './world.ts'
import { line, rounds, type Ref, type Session } from './scene.ts'

export function withinReach(ref: Ref) {
  return ref.type === 'item' && !ref.held && !ref.guarded && ref.distance === 0
}

// Match by kind after the entire pickup. This covers either order and "take all".
// The tool stays in inventory. Each matching supply can contribute exactly once.
function consumeWith<K extends Item['kind']>(
  g: Adventure, s: Session, toolKind: Item['kind'], supplyKind: K,
  apply: (tool: Item, supply: Extract<Item, { kind: K }>) => string
) {
  const held = Object.entries(g.items).filter(([id]) => s.items[id] === '$held')
  const tool = held.find(([, item]) => item.kind === toolKind)
  if (!tool) return
  const supplies = held.filter((entry): entry is [string, Extract<Item, { kind: K }>] =>
    entry[1].kind === supplyKind && entry[0] !== tool[0])
  if (!supplies.length) return
  const lines = supplies.map(([id, item]) => {
    const text = apply(tool[1], item)
    s.items[id] = '$spent'
    return line(text)
  })
  return { lines, focus: tool[0] }
}

function readiness(name: string, count: number) {
  return count
    ? `The ${name} is already loaded with ${rounds(count)}.`
    : `The ${name} is empty. Pick up ammunition to load it.`
}

export function pickUp(g: Adventure, s: Session, items: Pick<Ref, 'id' | 'name'>[]) {
  if (!items.length) return 'There’s nothing within reach to take.'
  const names = new Intl.ListFormat('en').format(items.map(r => `the ${r.name}`))
  const lines = [line(`You take ${names}.`)]
  for (const ref of items) {
    const item = g.items[ref.id]
    if (g.patrol && 'carries' in g.patrol && g.patrol.carries === ref.id) lines.push(line(g.patrol.stolen, 'success'))
    s.items[ref.id] = '$held'
    if (item.kind === 'gun') s.ammo += item.rounds
    if (item.kind === 'saw') lines.push(line(`At close range, try “fight” or “start ${item.name}”.`))
    if (item.kind === 'wearable') lines.push(line(`Try “wear ${item.name}”.`, 'hint'))
  }

  const loading = consumeWith(g, s, 'gun', 'ammo', (gun, box) => {
    s.ammo += box.amount
    return `You load the ${gun.name} with ${rounds(box.amount)} from the ${box.name}. ${rounds(s.ammo)} loaded.`
  })
  if (loading) return { lines: [...lines, ...loading.lines], focus: loading.focus }

  for (const ref of items) {
    const item = g.items[ref.id]
    if (item.kind === 'ammo') lines.push(line(`You stow ${rounds(item.amount)} in your inventory until you find a gun.`))
    if (item.kind === 'gun') lines.push(line(readiness(item.name, s.ammo)))
  }
  return { lines, focus: items.length === 1 ? items[0].id : undefined }
}

// Loading happens on pickup. Manual attempts only report readiness.
export function loadStatus(s: Session, refs: Ref[], target?: Ref) {
  const guns = refs.filter(r => r.held && r.weapon === 'gun')
  if (target && target.weapon !== 'gun') return `You can’t load the ${target.name}.`
  if (target && !target.held) return `Pick up the ${target.name} first.`
  if (!guns.length) return 'Pick up a gun first. Any ammunition you carry will load automatically.'
  return readiness(target?.name ?? guns[0].name, s.ammo)
}

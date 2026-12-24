import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { spawnSync } from 'node:child_process'
import { inventory, load, start, step, type Adventure, type Result } from '../src/engine/game.ts'
import { deadlineStatus, outcomeTitle, patrolStatus } from '../src/engine/scene.ts'
import { delivery } from './quest.ts'

const dockJSON = readFileSync('games/low-water.json', 'utf8')
const dock = load(dockJSON)
const lightJSON = readFileSync('games/last-light.json', 'utf8')
const light = load(lightJSON)
const pierJSON = readFileSync('games/pier-nine.json', 'utf8')
const pier = load(pierJSON)
const orbitJSON = readFileSync('games/cold-orbit.json', 'utf8')
const orbit = load(orbitJSON)
const island = load(readFileSync('games/lost-soles.json', 'utf8'))
const report = (r: Result) => r.lines.map(l => l.text).join('\n')
function run(commands: string, g: Adventure = dock, initial = start(g)) {
  return commands.split('/').reduce((result, command) => step(g, result.session, command), initial)
}
const intro = 'take gun/shoot/duck left/take chainsaw/use saw on raker'
const warning = run('take gun/shoot')

test('banner is optional and validated, and has no effect on play', () => {
  const data = JSON.parse(dockJSON)
  delete data.banner
  assert.equal(load(JSON.stringify(data)).banner, 'harbour')
  data.banner = 'noir-city'
  assert.deepEqual(run(intro, load(JSON.stringify(data))), run(intro))
  data.banner = 'unknown'
  assert.throws(() => load(JSON.stringify(data)), /banner/)
})

test('take all only picks up reachable items, with a single enemy response', () => {
  const result = run('take all')
  for (const cmd of ['get everything', 'grab all', 'pick up everything here', 'collect all']) {
    assert.deepEqual(run(cmd), result, cmd)
  }
  assert.equal(result.session.turn, 1)
  assert.equal(result.session.enemy?.at, 'bend')
  assert.deepEqual(inventory(dock, result.session), ['pistol', 'health box'])
  assert.equal(result.session.items.saw, 'rack')
  assert.equal(result.session.items.pass, 'desk')
  assert.equal(result.session.ammo, 4)
  assert.match(report(result), /You load the pistol with 3 rounds from the ammo box\. 4 rounds loaded/)
  const empty = run('take all', dock, result)
  assert.equal(empty.advanced, false)
  assert.deepEqual(empty.session, result.session)
  assert.equal(run('take all/shoot/shoot').session.ammo, 2)
  assert.equal(run('take gun/take all').session.ammo, 4)
  assert.deepEqual(run('s/take all', light), run('s/take key', light))
})

test('the ammo box stays in inventory until either pickup completes the pair', () => {
  const box = run('take ammo')
  assert.equal(box.session.items.ammo, '$held')
  assert.equal(box.session.ammo, 0)
  assert.match(report(box), /stow 3 rounds in your inventory/)
  assert.match(report(run('inventory', dock, box)), /ammo box \(3 rounds\).*0 rounds loaded/)
  const gun = run('take pistol')
  assert.match(report(gun), /already loaded with 1 round\./)
  const ammoFirst = run('take pistol', dock, box)
  const gunFirst = run('take ammo', dock, gun)
  assert.deepEqual(ammoFirst.session, gunFirst.session)
  for (const r of [ammoFirst, gunFirst]) {
    assert.equal(r.session.turn, 2)
    assert.equal(r.session.ammo, 4)
    assert.equal(r.session.items.ammo, '$spent')
    assert.deepEqual(inventory(dock, r.session), ['pistol'])
    assert.match(report(r), /You load the pistol with 3 rounds from the ammo box\. 4 rounds loaded/)
    assert.equal(run('take medkit', dock, r).session.ammo, 4)
  }
})

test('manual loading reports readiness without duplicating ammo or advancing the threat', () => {
  const ready = run('take pistol/take ammo')
  for (const cmd of ['load', 'reload', 'load pistol', 'load the pistol with the ammo', 'reload it']) {
    const result = run(cmd, dock, ready)
    assert.equal(result.advanced, false)
    assert.deepEqual(result.session, ready.session)
    assert.match(report(result), /already loaded with 4 rounds/)
  }
  assert.match(report(run('load pistol')), /Pick up the pistol first/)
  assert.match(report(run('take ammo/reload')), /Pick up a gun first/)
  assert.match(report(run('reload', dock, warning)), /empty/)
  assert.deepEqual(run('load gun', dock, warning).session, warning.session)
  assert.equal(run('take ammo', dock, warning).session.ammo, 3)
})

test('pickup rules match kinds across locations and consume each supply only once', () => {
  const data = JSON.parse(readFileSync('games/last-light.json', 'utf8'))
  data.items.cache = { kind: 'ammo', name: 'spare cartridges', at: 'landing', amount: 2 }
  data.items.pack = { kind: 'ammo', name: 'packet', at: 'landing', amount: 5 }
  data.items.flare = { kind: 'gun', name: 'signal launcher', at: 'study', rounds: 0, damage: 1 }
  const game = load(JSON.stringify(data))
  const result = run('take all/south/take launcher', game)
  assert.match(report(result), /load the signal launcher with 2 rounds from the spare cartridges/)
  assert.match(report(result), /load the signal launcher with 5 rounds from the packet/)
  assert.equal(result.session.ammo, 7)
  assert.deepEqual(inventory(game, result.session), ['signal launcher'])
  assert.equal(run('take all', game, result).session.ammo, 7)
  assert.deepEqual(run('restart', game, result).session, start(game).session)
})

test('natural combat phrases use the chainsaw in one turn when the pistol is empty', () => {
  const ready = run('take gun/shoot/duck left/take chainsaw')
  assert.match(report(ready), /start chainsaw/)
  const expected = run('use chainsaw', dock, ready)
  assert.equal(expected.session.turn, 5)
  assert.equal(expected.session.hp, 10)
  assert.equal(expected.session.enemy, undefined)
  for (const cmd of [
    'fight', 'attack', 'start chainsaw', 'start the chain saw', 'start it', 'rev the saw',
    'fight the monster', 'attack raker', 'attack with the saw', 'fight the raker using the chainsaw'
  ]) {
    assert.deepEqual(run(cmd, dock, ready), expected, cmd)
  }
})

test('choosing a weapon costs nothing until the player commits', () => {
  const ready = run('take gun/west/take chainsaw')
  const choice = run('attack the monster', dock, ready)
  assert.equal(choice.advanced, false)
  assert.match(report(choice), /Which weapon.*pistol.*chainsaw/)
  assert.equal(choice.session.enemy?.mark, 'rack')
  assert.deepEqual(run('cancel', dock, choice).session, ready.session)
  for (const answer of ['chainsaw', '2', 'start chainsaw', 'attack with chainsaw']) {
    assert.deepEqual(run(answer, dock, choice), run('use chainsaw', dock, ready), answer)
  }
  for (const answer of ['pistol', 'gun', '1']) {
    assert.deepEqual(run(answer, dock, choice), run('shoot', dock, ready), answer)
  }
})

test('combat respects visibility, possession, weapon range and explicit targets', () => {
  assert.deepEqual(run('take gun/fight'), warning)
  assert.deepEqual(run('wait/wait/attack'), run('wait/wait/punch'))
  for (const cmd of ['fight', 'attack', 'start chainsaw']) assert.equal(run(cmd).advanced, false)
  for (const cmd of ['start gun', 'attack door', 'attack with chainsaw', 'fight the lift door with the gun']) {
    assert.deepEqual(run('take gun/' + cmd).session, run('take gun').session)
  }
  const custom = JSON.parse(dockJSON)
  custom.items.saw.at = 'hoist'
  const game = load(JSON.stringify(custom))
  const ready = run('take saw', game)
  assert.equal(run('start chainsaw', game, ready).advanced, false)
  assert.equal(run('fight', game, ready).advanced, false)
})

test('opening transcript, strike cancellation and secret route', () => {
  const fight = run(intro)
  assert.equal(fight.session.turn, 5)
  assert.equal(fight.session.at, 'rack')
  assert.equal(fight.session.enemy, undefined)
  assert.match(report(fight), /Silence/)
  const end = run('search south wall/open hatch/south/east', dock, fight)
  assert.equal(end.session.outcome, 'escaped')
  assert.equal(end.session.turn, 9)
  assert.equal(end.session.hp, 10)
  assert.equal(end.session.doors['hoist.south'], 'locked')
  assert.equal(end.session.items.pass, 'desk')
})

test('key route, two-object commands and pronoun focus', () => {
  for (const unlock of ['unlock door with card', 'use keycard on door', 'unlock door', 'unlock south with it']) {
    const { session } = run(`take gun/take ammo/shoot/shoot/east/take card/west/${unlock}/open it/south`)
    assert.equal(session.outcome, 'escaped', unlock)
    assert.equal(session.turn, 10)
    assert.equal(session.hp, 6)
    assert.equal(session.ammo, 2)
    assert.ok(inventory(dock, session).includes('amber key card'))
  }
})

test('reaching the lift wins before an incoming hit', () => {
  const result = run('e/get key/w/unlock door/open it/s')
  assert.equal(result.session.hp, 6)
  assert.equal(result.session.turn, 6)
  assert.equal(result.session.outcome, 'escaped')
  assert.deepEqual(run('wait', dock, result).session, result.session)
})

test('every movement phrase dodges with the same result', () => {
  assert.equal(warning.session.enemy?.mark, 'hoist')
  const expected = run('west', dock, warning)
  for (const input of ['left', 'Strafe LEFT!', 'duck left', 'sidestep to the left', 'go west', 'w', 'move to the west', 'dodge left', 'quickly duck to my left']) {
    assert.deepEqual(run(input, dock, warning), expected, input)
  }
  assert.equal(expected.session.at, 'rack')
  assert.equal(expected.session.turn, 3)
  assert.equal(expected.session.hp, 10)
  assert.deepEqual(expected.session.enemy, { at: 'grate', hp: 2 })
  assert.deepEqual(run('duck right'), run('go east'))
  assert.deepEqual(run('forward'), run('n'))
  assert.deepEqual(run('n/back'), run('n/south'))
  assert.equal(warning.session.turn, 2)
})

test('look left costs a turn and keeps the player in the line of attack', () => {
  const r = run('look left', dock, warning)
  assert.match(report(r), /chainsaw/)
  assert.doesNotMatch(report(r), /key card/)
  assert.equal(r.session.at, 'hoist')
  assert.equal(r.session.turn, 3)
  assert.equal(r.session.hp, 6)
})

test('each observation reports the pre-move scene, then advances the enemy once', () => {
  assert.match(report(start(dock)), /scraping far to the north/)
  assert.doesNotMatch(report(start(dock)), /raker/)
  for (const [phrases, clue] of [
    [['look', 'look around', 'survey the room'], /lift door/],
    [['listen', 'listen out', 'listen carefully'], /Three short scrapes.*far/i],
    [['examine', 'look closely', 'inspect'], /3 rounds/],
    [['look at the gun', 'inspect pistol', 'examine gun'], /2 damage per shot/]
  ] as const) {
    for (const command of phrases) {
      const r = run(command)
      assert.equal(r.session.turn, 1)
      assert.equal(r.session.enemy?.at, 'bend')
      assert.match(report(r).split('The raker')[0], clue)
      assert.match(report(r), /raker.*two steps north/)
    }
  }
  assert.equal(run('listen/look/examine').session.hp, 6)
  assert.equal(run('look/look/look').session.hp, 6)
})

test('unknowns, obstacles, ambiguous directions and empty weapons are free', () => {
  for (const cmd of ['help', '?', 'i', 'whut', 'open door', 'south', 'left or right', 'take gun and go west', 'shoot', 'take key', 'north', 'unlock door']) {
    const result = run(cmd, dock, warning)
    assert.equal(result.advanced, false, cmd)
    assert.deepEqual(result.session, warning.session, cmd)
  }
  assert.match(report(run('take card')), /desk.*east/i)
  assert.equal(run('take saw').session.turn, 0)
})

test('a clarification charges only on resolution and supports cancellation', () => {
  const q = run('take box', dock, warning)
  assert.match(report(q), /ammo box.*health box/)
  assert.equal(q.session.turn, 2)
  assert.equal(q.session.enemy?.mark, 'hoist')
  assert.deepEqual(run('cancel', dock, q).session, warning.session)
  assert.deepEqual(run('duck left', dock, q), run('duck left', dock, warning))
  for (const answer of ['ammo', '1', 'the ammo box']) {
    const { session } = run(answer, dock, q)
    assert.equal(session.turn, 3)
    assert.equal(session.ammo, 3)
    assert.equal(session.hp, 6)
    assert.equal(session.question, undefined)
  }
})

test('healing caps at starting health, cannot be wasted or repeated', () => {
  assert.equal(run('take medkit/use it').session.turn, 1)
  const r = run('take gun/take medkit/take ammo/shoot/shoot/use medkit')
  assert.equal(r.session.hp, 10)
  assert.equal(r.session.turn, 6)
  assert.equal(r.session.items.kit, '$spent')
  assert.equal(run('use it', dock, r).advanced, false)
  assert.equal(run('use health box', dock, r).advanced, false)
  assert.equal(run('take ammo', dock, r).advanced, false)
})

test('waiting is fatal, restart resets all state', () => {
  let r = start(dock)
  for (const hp of [10, 10, 6, 6, 2, 2, 0]) {
    r = run('wait', dock, r)
    assert.equal(r.session.hp, hp)
  }
  assert.equal(r.session.outcome, 'dead')
  assert.equal(run('take gun', dock, r).advanced, false)
  assert.deepEqual(run('restart', dock, r).session, start(dock).session)
  assert.deepEqual(run(intro + '/search/open hatch/restart').session, start(dock).session)
  assert.deepEqual(run('take box/restart').session, start(dock).session)
})

test('hearing alone gives no target, melee needs adjacency and punching is always available', () => {
  const hidden = run('take gun/west')
  assert.match(report(hidden), /scraping/)
  assert.doesNotMatch(report(hidden), /raker/)
  for (const cmd of ['shoot monster', 'shoot', 'examine raker']) {
    assert.deepEqual(run(cmd, dock, hidden).session, hidden.session)
  }
  assert.equal(run('wait/punch').session.turn, 1)
  assert.equal(run('wait/wait/punch').session.enemy?.hp, 3)
  assert.equal(run('take gun/fire at monster').session.ammo, 0)
  assert.deepEqual(run('take gun/fire the pistol at the monster'), warning)
})

test('a hidden door has no vocabulary until searched and is shared in both directions', () => {
  const before = run(intro)
  assert.doesNotMatch(report(run('look', dock, before)), /hatch/)
  assert.deepEqual(run('open hatch', dock, before), run('open unicorn', dock, before))
  assert.equal(run('south', dock, before).advanced, false)
  const miss = run('search north wall', dock, before)
  assert.equal(miss.advanced, true)
  assert.equal(miss.session.doors['rack.south'], 'hidden')
  const back = run('search/open service hatch/south/north', dock, before)
  assert.deepEqual(run('search/open it/south/north', dock, before), back)
  assert.equal(back.session.at, 'rack')
  assert.match(report(back), /open service hatch/)
})

test('the oil tin arrives within reach and can be caught, inspected and kept', () => {
  const before = run('take all/shoot/shoot/wait')
  assert.equal(run('take oil can', dock, before).advanced, false)
  const arrival = run('wait', dock, before)
  assert.match(report(arrival), /oil tin bobs into reach/)
  assert.equal(arrival.session.items.tin, 'hoist')
  for (const cmd of ['take the oil can', 'grab it', 'catch the tin', 'pick up the empty oil tin', 'take all']) {
    const caught = run(cmd, dock, arrival)
    assert.equal(caught.session.turn, 6, cmd)
    assert.match(report(caught), /You take the oil tin/)
    assert.equal(run('take oilcan', dock, caught).advanced, false)
  }
  const studied = run('inventory/help/look/examine tin', dock, arrival)
  assert.match(report(studied), /oil tin is empty/)
  const kept = run('take it', dock, studied)
  assert.equal(kept.session.turn, 8)
  assert.doesNotMatch(report(kept), /sweeps/)
  assert.ok(inventory(dock, kept.session).includes('oil tin'))
  assert.doesNotMatch(report(run('examine water', dock, kept)), /oil tin/)
  assert.deepEqual(run('restart', dock, kept).session, start(dock).session)
})

test('an unclaimed tin stays where it arrived and washes away after three turns', () => {
  const arrival = run(intro)
  assert.equal(arrival.session.items.tin, 'rack')
  const left = run('east/take can', dock, arrival)
  assert.equal(left.advanced, false)
  assert.match(report(left), /tool rack/)
  const gone = run('west/wait', dock, left)
  assert.equal(gone.session.turn, 8)
  assert.match(report(gone), /sweeps the oil tin away/)
  assert.equal(run('take tin', dock, gone).advanced, false)
  assert.doesNotMatch(report(run('look', dock, gone)), /oil tin/)
  const unlocked = run('e/get key/w/take all/unlock door')
  assert.match(report(unlocked), /oil tin bobs/)
  assert.match(report(run('open it', dock, unlocked)), /open the lift door/)
})

test('the flood rises once per paid turn, even after killing the raker', () => {
  let r = start(dock)
  const commands = ['take all', 'shoot', 'shoot', 'examine water', 'listen', 'look', 'search']
  for (let turn = 0; turn < 18; turn++) {
    assert.equal(r.session.turn, turn)
    assert.equal(r.session.outcome, 'playing')
    assert.equal(deadlineStatus(dock, r.session)?.value, `${turn * 10} cm`)
    assert.equal(deadlineStatus(dock, r.session)?.remaining, 18 - turn)
    if (turn === 2) assert.ok(r.session.enemy?.mark)
    if (turn >= 3) assert.equal(r.session.enemy, undefined)
    if (turn === 4) assert.match(report(r), /30 cm/)
    if (turn === 5) assert.match(report(r), /splash.*knees/s)
    if (turn === 17) {
      assert.match(report(r), /last breath/)
      assert.equal(r.session.hp, 10)
    }
    const free = run('help/inventory/reload/nonsense/open door', dock, r)
    assert.deepEqual(free.session, r.session)
    r = run(commands[turn] ?? 'wait', dock, free)
  }
  assert.equal(r.session.outcome, 'dead')
  assert.equal(r.session.hp, 0)
  assert.equal(outcomeTitle(dock, r.session), 'You drowned')
  assert.match(report(r), /drown/)
  assert.deepEqual(run('move east', dock, r).session, r.session)
  assert.deepEqual(run('restart', dock, r).session, start(dock).session)
})

test('dodging every strike still leaves the player exposed to the flood', () => {
  const ready = run('w/search/open hatch' + '/s/n'.repeat(7))
  assert.equal(ready.session.turn, 17)
  assert.equal(ready.session.hp, 10)
  assert.equal(ready.session.enemy?.mark, 'rack')
  const drowned = run('s', dock, ready)
  assert.equal(drowned.session.at, 'pit')
  assert.equal(drowned.session.outcome, 'dead')
  assert.match(report(drowned), /drown/)
  assert.doesNotMatch(report(drowned), /hits you|next turn/)
})

test('both the key and the secret route can beat the flood on the final turn', () => {
  for (const path of [
    'take all/shoot/shoot/east/take key/west/unlock door/open it',
    intro + '/search/open hatch/south'
  ]) {
    const ready = run(path + '/wait'.repeat(9))
    assert.equal(ready.session.turn, 17)
    const result = run(ready.session.at === 'pit' ? 'east' : 'south', dock, ready)
    assert.equal(result.session.turn, 18)
    assert.equal(result.session.outcome, 'escaped')
    assert.doesNotMatch(report(result), /drown/)
    assert.equal(run('look', dock, ready).session.outcome, 'dead')
  }
})

const toDoor = 'south/pick up the brass key/north/go upstairs/use key on gate/open it'
const toLamp = toDoor + '/east'

test('stairs go both ways, and the door and lamp require local interaction', () => {
  const upstairs = run('up', light)
  for (const command of ['u', 'go upstairs', 'climb', 'climb the spiral stairs', 'go up the stairs', 'ascend']) {
    assert.deepEqual(run(command, light), upstairs, command)
  }
  assert.equal(upstairs.session.at, 'watch')
  assert.match(report(upstairs), /brass door is locked/)
  for (const command of ['down', 'd', 'go downstairs', 'descend the stairs', 'climb down']) {
    assert.equal(run(command, light, upstairs).session.at, 'landing')
  }
  for (const cmd of ['unlock door', 'open it', 'east', 'light the lamp']) {
    assert.equal(run(cmd, light, upstairs).advanced, false)
  }
  const door = run(toDoor, light)
  assert.equal(door.session.doors['watch.east'], 'open')
  assert.equal(run('activate lamp', light, door).advanced, false)
  const lamp = run(toLamp, light)
  for (const cmd of ['enter the lamp room', 'go through the door', 'step through it']) {
    assert.deepEqual(run(cmd, light, door), lamp)
  }
  assert.equal(lamp.session.at, 'lantern')
  assert.equal(lamp.session.outcome, 'playing')
  assert.match(report(lamp), /activate lamp/)
  assert.equal(run('take lamp', light, lamp).advanced, false)
  for (const cmd of ['activate lamp', 'light the beacon', 'use switch', 'switch on the lamp', 'turn the light on', 'start lantern']) {
    const saved = run(cmd, light, lamp)
    assert.equal(saved.session.outcome, 'won', cmd)
    assert.equal(saved.session.turn, 8)
    assert.equal(outcomeTitle(light, saved.session), 'Ship saved')
    assert.match(report(saved), /safe water/)
    assert.doesNotMatch(report(saved), /escaped|HP/)
  }
})

test('the ship closes in without combat and the last action can still save it', () => {
  assert.equal(start(light).session.enemy, undefined)
  assert.match(report(run('listen', light)), /horn.*far/)
  assert.match(report(run('look at ship', light)), /600 m/)
  const ready = run(toLamp + '/wait/wait/listen', light)
  assert.match(report(ready), /engines are in reverse/)
  assert.equal(deadlineStatus(light, ready.session)?.value, '100 m')
  const last = run('examine lamp', light, ready)
  assert.match(report(last), /Light the lamp now/)
  assert.equal(deadlineStatus(light, last.session)?.remaining, 1)
  assert.equal(run('help/inventory/turn it on', light, last).session.outcome, 'won')
  const wreck = run('wait', light, last)
  assert.equal(wreck.session.outcome, 'failed')
  assert.equal(wreck.session.hp, light.hp)
  assert.equal(wreck.session.turn, 12)
  assert.match(report(wreck), /ship strikes the reef/)
  assert.doesNotMatch(report(wreck), /died|saved|escaped/)
  assert.deepEqual(run('light lamp', light, wreck).session, wreck.session)
  assert.deepEqual(run('restart', light, wreck).session, start(light).session)
  const tooLate = run(toDoor + '/wait'.repeat(5) + '/east', light)
  assert.equal(tooLate.session.outcome, 'failed')
})

const readyToLeave = 'look under the carpet/take it/use the wire on the latch/open it'

test('Pier Nine starts locked with a hidden tool and requires preparation even at a stop', () => {
  const first = start(pier)
  assert.match(report(first), /private eye.*boot of a moving car/)
  assert.doesNotMatch(report(first), /wire/)
  for (const cmd of ['take wire', 'take all', 'escape', 'open trunk', 'pull release cable']) {
    assert.equal(run(cmd, pier).advanced, false, cmd)
  }
  const found = run('search boot', pier)
  assert.match(report(found), /bent wire/)
  assert.equal(run('hook cable', pier, found).advanced, false)
  assert.doesNotMatch(report(run('search', pier, found)), /wire/)
  const ready = run(readyToLeave, pier)
  assert.equal(ready.session.turn, 4)
  assert.equal(ready.session.doors['boot.up'], 'open')
  assert.deepEqual(run('search/take all/unlock trunk with wire/open boot', pier).session, ready.session)
  const stopped = run('wait/'.repeat(5) + 'wait', pier)
  assert.equal(deadlineStatus(pier, stopped.session)?.stage?.state, 'Red light')
  assert.equal(run('escape', pier, stopped).advanced, false)
  assert.equal(run('lift carpet/get wire/hook the cable/escape', pier, stopped).session.at, 'boot')
})

test('all escape phrases and movement routes respect both red lights and the intervening green', () => {
  let r = run(readyToLeave, pier)
  for (let turn = 4; turn <= 13; turn++) {
    const stopped = [6, 7, 8, 11, 12, 13].includes(turn)
    assert.equal(r.session.turn, turn)
    assert.equal(deadlineStatus(pier, r.session)?.stage?.state === 'Red light', stopped)
    for (const cmd of ['escape', 'get out', 'jump out', 'climb out of the boot', 'exit', 'up', 'go through the lid', 'enter pavement']) {
      const result = run(cmd, pier, r)
      assert.equal(result.advanced, stopped, `turn ${turn}, ${cmd}`)
      if (stopped) {
        assert.equal(result.session.outcome, 'escaped')
        assert.equal(result.session.at, 'street')
        assert.doesNotMatch(report(result), /HP|shot echoes/)
      } else {
        assert.match(report(result), /moving/)
        assert.deepEqual(result.session, r.session)
      }
    }
    r = run('help/inventory/listen', pier, r)
  }
  assert.equal(r.session.outcome, 'dead')
  assert.equal(r.session.at, 'pier')
  assert.match(report(r), /Pier Nine.*shot/)
  assert.equal(run('escape', pier, r).advanced, false)
  assert.deepEqual(run('restart', pier, r).session, start(pier).session)
})

test('timing and search rules come from the game file', () => {
  const custom = JSON.parse(pierJSON)
  custom.title = 'Interlude'
  custom.deadline.stages[2].turn = 5
  custom.commands.up = ['leave quietly']
  const game = load(JSON.stringify(custom))
  assert.equal(run(readyToLeave + '/wait/leave quietly', game).session.outcome, 'escaped')
  custom.places.boot.up.during.state = 'Unknown'
  assert.throws(() => load(JSON.stringify(custom)), /places.boot.up.during.state/)
  assert.throws(() => load(pierJSON.replace('"at": "pier"', '"at": "missing"')), /deadline.failure.at/)
  const dockData = JSON.parse(dockJSON)
  dockData.items.tin.hidden = 'Something shiny.'
  assert.throws(() => load(JSON.stringify(dockData)), /items.tin.hidden/)
})

const leaveCell = 'listen/wait/steal key/unlock cell/open it/leave cell'
const getPass = leaveCell + '/e/n/e/search ledger/get key'
const reachGate = getPass + '/wait/wait/w/w/wait/wait/w/w/get gun/e/e/wait/n'
const openGate = reachGate + '/unlock door/open it'
const getSuit = openGate + '/shoot/fight/n/climb ladder/w/open locker/take spacesuit'
const readyForRescue = getSuit + '/put on suit/east/open hatch'

test('the cell key is only reachable at the bars and the guard loops until it is stolen', () => {
  const first = start(orbit)
  assert.match(report(first), /warden copied your ID/)
  for (const phrase of ['take key', 'take all', 'steal key', 'unlock door', 'n', 'open bars']) {
    assert.deepEqual(run(phrase, orbit).session, first.session)
  }
  const passing = run('wait/listen', orbit)
  assert.match(report(passing), /Steal it now/)
  assert.equal(patrolStatus(orbit, passing.session)?.reachable, true)
  assert.deepEqual(run('help/i/typo', orbit, passing).session, passing.session)
  for (const phrase of ['steal key', 'take it', 'pickpocket the guard', 'steal the key off the guard', 'take all']) {
    const taken = run(phrase, orbit, passing)
    assert.equal(taken.session.turn, 3, phrase)
    assert.equal(taken.session.items.cellkey, '$held')
  }
  const missed = run('look/steal key', orbit, passing)
  assert.equal(missed.advanced, false)
  assert.equal(missed.session.turn, 3)
  const again = run('wait/'.repeat(7) + 'get key', orbit, missed)
  assert.equal(again.session.turn, 11)
  assert.equal(again.session.items.cellkey, '$held')
  const later = run('wait/'.repeat(7) + 'steal key', orbit, again)
  assert.equal(later.advanced, false)
  assert.deepEqual(inventory(orbit, later.session), ['brass key'])
})

test('the guard catches a collision, a head-on pass or a player who lingers, but skips cover', () => {
  const safe = run(getPass, orbit)
  assert.equal(safe.session.at, 'records')
  assert.equal(safe.session.items.pass, '$held')
  for (const commands of ['w', 'wait/w']) {
    const caught = run(commands, orbit, safe)
    assert.equal(caught.session.outcome, 'failed')
    assert.equal(outcomeTitle(orbit, caught.session), 'Recaptured')
    assert.equal(caught.session.hp, orbit.hp)
    assert.deepEqual(run('restart', orbit, caught).session, start(orbit).session)
  }
  assert.equal(run('wait/wait/w', orbit, safe).session.outcome, 'playing')
  const danger = run(leaveCell + '/w', orbit)
  assert.match(report(run('wait', orbit, danger)), /Move now/)
  for (const cmd of ['wait/wait', 'wait/n']) {
    assert.equal(run(cmd, orbit, danger).session.outcome, 'failed')
  }
  const gate = run(reachGate, orbit)
  assert.equal(run('unlock gate with brass key', orbit, gate).advanced, false)
  assert.equal(run('wait/wait/wait/wait/unlock gate/open it', orbit, gate).session.ending, 'Recaptured')
})

test('the sentry blocks the passage until defeated and cannot be lured away', () => {
  const gate = run(openGate, orbit)
  assert.equal(gate.session.enemy?.mark, 'gate')
  assert.match(report(run('north', orbit, gate)), /blocks/)
  const retreat = run('south/wait/wait', orbit, gate)
  assert.equal(retreat.session.enemy?.at, 'post')
  assert.equal(retreat.session.hp, 8)
  assert.equal(run('wait/wait/wait', orbit, gate).session.outcome, 'dead')
  const fight = run('shoot robot/fight', orbit, gate)
  assert.equal(fight.session.enemy, undefined)
  assert.equal(fight.session.hp, 4)
  assert.equal(fight.session.ammo, 1)
  assert.equal(run('n', orbit, fight).session.at, 'post')
})

test('the final climb needs a worn suit and one of two clear passes', () => {
  const shaft = run(openGate + '/shoot/shoot/n/u/open hatch', orbit)
  assert.match(report(run('up', orbit, shaft)), /wearing the space suit/)
  const carrying = run(getSuit, orbit)
  assert.equal(carrying.session.items.suit, '$held')
  assert.equal(run('east/open hatch/up', orbit, carrying).advanced, false)
  for (const cmd of ['suit up', 'use spacesuit', 'wear suit', 'put the space suit on', 'don it']) {
    const dressed = run(cmd, orbit, carrying)
    assert.equal(dressed.session.items.suit, '$worn', cmd)
    assert.ok(inventory(orbit, dressed.session).includes('space suit (worn)'))
    assert.equal(run('wear suit', orbit, dressed).advanced, false)
  }
  const ready = run(readyForRescue, orbit)
  assert.equal(ready.session.turn, 36)
  assert.equal(run('climb ladder', orbit, ready).session.outcome, 'escaped')
  for (let turn = 36; turn < 52; turn++) {
    const prompt = turn === 36 ? ready : run(Array(turn - 36).fill('wait').join('/'), orbit, ready)
    const climb = run('climb to the surface', orbit, prompt)
    if (turn <= 38 || turn >= 46) {
      assert.equal(climb.session.outcome, 'escaped', String(turn))
      assert.equal(climb.session.at, 'surface')
      assert.match(report(climb), /Kite/)
    } else {
      assert.equal(climb.session.outcome, 'failed')
      assert.equal(outcomeTitle(orbit, climb.session), 'Crew captured')
    }
  }
  const missed = run(Array(16).fill('wait').join('/'), orbit, ready)
  assert.equal(outcomeTitle(orbit, missed.session), 'Pickup missed')
  assert.deepEqual(run('restart', orbit, missed).session, start(orbit).session)
})

test('patrol routes, their carried item and clothing requirements are validated', () => {
  const data = JSON.parse(orbitJSON)
  data.patrol.route.reverse()
  const reversed = load(JSON.stringify(data))
  assert.equal(patrolStatus(reversed, start(reversed).session)?.at, 'kiln')
  data.patrol.route.pop()
  assert.throws(() => load(JSON.stringify(data)), /patrol.route/)
  assert.throws(() => load(orbitJSON.replace('"passes": "row"', '"passes": "gate"')), /patrol.passes/)
  assert.throws(() => load(orbitJSON.replace('"carries": "cellkey"', '"carries": "missing"')), /patrol.carries/)
  assert.throws(() => load(orbitJSON.replace('"wear": "suit"', '"wear": "gun"')), /shaft.up.wear/)
})

test('failed keys cannot unlock and the lock is shared by both sides', () => {
  const custom = JSON.parse(dockJSON)
  delete custom.enemy
  custom.start = 'lift'
  custom.goal = 'desk'
  custom.items.pass.at = 'lift'
  custom.items.falsekey = { name: 'red key', kind: 'key', at: 'lift' }
  const reverse = load(JSON.stringify(custom))
  const r = run('take amber/take red/unlock door with red', reverse)
  assert.equal(r.advanced, false)
  assert.equal(r.session.doors['hoist.south'], 'locked')
  const back = run('unlock door with amber/open it/north/south', reverse, r)
  assert.equal(back.session.at, 'lift')
  assert.equal(back.session.turn, 6)
})

test('a closed door blocks sight, sound and pursuit until opened', () => {
  const data = JSON.parse(dockJSON)
  delete data.deadline
  data.places.hoist.north = { to: 'grate', name: 'shutter' }
  data.enemy.at = 'bend'
  const game = load(JSON.stringify(data))
  const waiting = run('listen/wait/look', game)
  assert.equal(waiting.session.enemy?.at, 'bend')
  assert.match(report(run('listen', game)), /nothing nearby/)
  assert.doesNotMatch(report(waiting), /raker|scraping/)
  const opened = run('open shutter', game, waiting)
  assert.equal(opened.session.enemy?.at, 'grate')
  assert.equal(opened.session.enemy?.mark, 'hoist')
  assert.match(report(opened), /raker/)
})

function loadExample(file: string) {
  const block = readFileSync(file, 'utf8').match(/```json\r?\n([\s\S]*?)\r?\n```/)
  assert.ok(block, `Missing JSON example in ${file}`)
  return load(block[1])
}

test('the tiny README adventure can be pasted into a file and played', () => {
  const game = loadExample('README.md')
  assert.equal(deadlineStatus(game, start(game).session), undefined)
  assert.equal(run('wait/'.repeat(24) + 'take pass/unlock gate/open it/east', game).session.outcome, 'escaped')
})

test('the AGENTS.md walkthrough catches the tram in six turns or on the final turn', () => {
  const game = loadExample('AGENTS.md')
  const ready = run('lift timetable/take it/tap pass/open it', game)
  assert.equal(ready.session.turn, 4)
  const early = run('board tram', game, ready)
  assert.equal(early.advanced, false)
  assert.match(report(early), /Wait for the tram/)
  const ride = run('wait/board tram', game, ready)
  assert.equal(ride.session.outcome, 'escaped')
  assert.equal(ride.session.turn, 6)
  assert.equal(run('wait/wait/wait/board tram', game, ready).session.outcome, 'escaped')
  const missed = run('wait/wait/wait/wait', game, ready)
  assert.equal(outcomeTitle(game, missed.session), 'Stranded')
})

const exploreIsland = 'w/take gown/put it on/search hem/take photo/e/s/search vest/take whistle/n'
const toSnakes = exploreIsland + '/n/u/u/look through telescope/read notice/u/listen to holy man/w'
const toCove = toSnakes + '/follow soles/w/s'
const unlockCage = toCove + '/distract poachers/search boot/unlock cage'
const leaveIsland = 'n/e/e/d/d/give cub to tiger/enter cave/search corpse/take it/leave cave/u/u/w/w/board boat/start engine'

test('Island of Lost Soles keeps the cub, cave and engine behind their respective clues', () => {
  const shore = run(exploreIsland, island)
  assert.ok(inventory(island, shore.session).includes('wedding dress (worn)'))
  assert.equal(run('take telescope', island, run('n/u/u', island)).advanced, false)
  assert.equal(run(toSnakes + '/west', island).advanced, false)
  assert.equal(run(toSnakes + '/avoid snakes/w/board boat/start engine', island).advanced, false)
  const missing = run('n/u/u/u/w/avoid snakes/w/s/distract poachers', island)
  assert.equal(missing.advanced, false)
  assert.match(report(missing), /yellow life vest/)
  const camp = run(toCove, island)
  for (const command of ['take all', 'search camp', 'unlock cage', 'rescue cub']) {
    assert.deepEqual(run(command, island, camp).session, camp.session)
  }
  assert.deepEqual(run('blow the pilot’s whistle twice', island, camp), run('distract poachers', island, camp))
  const rescued = run(unlockCage + '/free tiger cub', island)
  assert.equal(rescued.session.turn, 25)
  assert.equal(deadlineStatus(island, rescued.session), undefined)
  const mouth = run('n/e/e/d/d', island, rescued)
  assert.equal(run('enter cave', island, mouth).advanced, false)
  const cave = run('return cub to father/enter cave', island, mouth)
  assert.equal(cave.session.at, 'cave')
  assert.equal(cave.session.items.cub, '$spent')
  assert.equal(run('take all', island, cave).advanced, false)
  const won = run(leaveIsland, island, rescued)
  assert.equal(won.session.outcome, 'won')
  assert.equal(won.session.turn, 41)
})

test('the tiger patrol and raft can end a run, but the cub can be rescued on turn 48', () => {
  const caught = run('wait/'.repeat(6) + 'n', island)
  assert.equal(outcomeTitle(island, caught.session), 'One more pair')
  const last = run(unlockCage + '/wait'.repeat(23), island)
  assert.equal(deadlineStatus(island, last.session)?.remaining, 1)
  const late = run('wait', island, last)
  assert.equal(late.session.outcome, 'failed')
  assert.match(report(late), /poachers push off/)
  for (const loss of [caught, late]) assert.deepEqual(run('restart', island, loss).session, start(island).session)
  const won = run('open cage/' + leaveIsland, island, last)
  assert.equal(won.session.outcome, 'won')
  assert.equal(won.session.turn, 64)
})

const dispatch = load(JSON.stringify(delivery))

test('fixtures stay put, quest actions are local, ordered and award their items once', () => {
  const first = start(dispatch)
  assert.match(report(run('use phone', dispatch)), /Print a label/)
  for (const cmd of ['take phone', 'take all', 'wrap parcel', 'take parcel', 'start van', 'use van', 'quests']) {
    assert.deepEqual(run(cmd, dispatch).session, first.session, cmd)
  }
  const printed = run('run the printer', dispatch)
  assert.deepEqual(printed, run('print label', dispatch))
  assert.match(report(run('look', dispatch, printed)), /label sits/)
  const ready = run('wrap the parcel', dispatch, printed)
  assert.deepEqual(inventory(dispatch, ready.session), ['parcel'])
  assert.match(report(run('look', dispatch, ready)), /tray is empty/)
  assert.deepEqual(run('print label/wrap parcel/give parcel', dispatch, ready).session, ready.session)
  const journal = run('quests', dispatch, ready)
  assert.deepEqual(journal.session, ready.session)
  assert.match(report(journal), /Print label.*Wrap parcel/s)
  assert.doesNotMatch(report(journal), /Signed for/)
})

test('the last turn can cancel a deadline, allow a handoff and leave the goal to finish later', () => {
  assert.equal(patrolStatus(dispatch, start(dispatch).session)?.label, 'On break.')
  assert.equal(run('wait/n', dispatch).session.ending, 'Caught')
  const last = run('wait/wait/print label', dispatch)
  assert.equal(outcomeTitle(dispatch, run('wait', dispatch, last).session), 'Missed')
  const ready = run('wrap parcel', dispatch, last)
  assert.equal(ready.session.turn, 4)
  assert.equal(deadlineStatus(dispatch, ready.session), undefined)
  assert.equal(patrolStatus(dispatch, ready.session)?.safe, true)
  const yard = run('wait/n', dispatch, ready)
  assert.match(report(yard), /Staff only/)
  assert.doesNotMatch(report(yard), /keys/)
  assert.deepEqual(run('n/take all/examine keys/examine pickup', dispatch, yard).session, yard.session)
  const done = run('give parcel', dispatch, yard)
  assert.equal(patrolStatus(dispatch, done.session), undefined)
  assert.deepEqual(inventory(dispatch, done.session), [])
  assert.deepEqual(run('give parcel', dispatch, done).session, done.session)
  const won = run('n/take keys/s/s/start van', dispatch, done)
  assert.equal(won.session.outcome, 'won')
  assert.equal(won.session.turn, 12)
  assert.deepEqual(run('restart', dispatch, won), { ...start(dispatch), restarted: true })
})

test('quest references, prerequisites and handoffs are checked when loading', () => {
  const json = JSON.stringify(delivery)
  for (const [from, to, error] of [
    ['"after":"print"', '"after":"wrap"', /quests.wrap.after/],
    ['"after":"print"', '"after":"missing"', /quests.wrap.after/],
    ['"command":"wrap parcel"', '"command":"Print the label!"', /quests.wrap.command/],
    ['"command":"wrap parcel"', '"command":"restart"', /quests.wrap.command/],
    ['"item":"box"', '"item":"phone"', /quests.deliver.item/],
    ['"quest":"wrap"', '"quest":"missing"', /items.box.at.quest/],
    ['"quest":"wrap"', '"quest":"deliver"', /quests.deliver.item/],
    ['"quest":"deliver"', '"quest":"missing"', /places.store.requires.quest/],
    ['"key":"keys"', '"key":"box"', /goal.key/],
    ['"until":"wrap"', '"until":"missing"', /deadline.until/],
    ['"until":"deliver"', '"until":"print"', /patrol.until/]
  ] as const) assert.throws(() => load(json.replace(from, to)), error)
})

test('malformed games fail with useful paths', () => {
  assert.throws(() => load('{'))
  assert.ok(Object.isFrozen(dock.exits.hoist.south))
  for (const [from, to, error] of [
    ['"rounds": 1', '"rounds": -1', /items.sidearm.rounds/],
    ['"key": "pass"', '"key": "kit"', /places.hoist.south.key/],
    ['"start": "hoist"', '"start": "nowhere"', /start/],
    ['"turns": 18', '"turns": 0', /deadline.turns/],
    ['"step": 10', '"step": 0', /deadline.step/],
    ['"duration": 3', '"duration": 0', /items.tin.at/],
    ['"turn": 5, "duration"', '"turn": 18, "duration"', /items.tin.at.turn/],
    ['"turn": 17', '"turn": 18', /deadline.stages.6.turn/],
    ['"turn": 2', '"turn": 0', /deadline.stages.1.turn/],
    ['"to": "pit"', '"to": "pond"', /rack.south.to/],
    ['"name": "Desk"', '"name": "Desk", "west": "rack"', /desk.west/],
    ['"name": "Desk"', '"name": "Desk", "typo": true', /places.desk/]
  ] as const) assert.throws(() => load(dockJSON.replace(from, to)), error)
  assert.throws(() => load(lightJSON.replace('"at": "lantern"', '"at": "missing"')), /goal.at/)
  assert.throws(() => load(lightJSON.replace('"up": "watch"', '"up": "missing"')), /landing.up/)
})

test('CLI reads piped commands, loads a selected file and rejects invalid data before play', () => {
  const result = spawnSync(process.execPath, ['src/cli.ts', 'games/last-light.json'], {
    input: 's\nget key\nn\nu\nunlock door\nopen gate\ne\nlight lamp\nquit\n', encoding: 'utf8'
  })
  assert.equal(result.status, 0)
  assert.match(result.stdout, /^Tick Tick · LAST LIGHT/)
  assert.match(result.stdout, /Ship to reef 550 m · 11 turns left/)
  assert.match(result.stdout, /Ship saved in 8 turns/)
  assert.doesNotMatch(result.stdout, /HP|loaded/)
  const fail = spawnSync(process.execPath, ['src/cli.ts', 'package.json'], { encoding: 'utf8' })
  assert.equal(fail.status, 1)
  assert.equal(fail.stdout, '')
})

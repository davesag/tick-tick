import { readFile } from 'node:fs/promises'
import { createInterface } from 'node:readline'
import { load, start, step, type Line } from './engine/game.ts'
import { deadlineStatus, hasCombat, outcomeTitle, patrolStatus } from './engine/scene.ts'

const interactive = process.stdin.isTTY && process.stdout.isTTY
const colour = interactive && !process.env.NO_COLOR
const paint = (code: string, text: string) => colour ? `\x1b[${code}m${text}\x1b[0m` : text
const tones = { story: '0', place: '1;36', sound: '33', danger: '1;31', success: '32', hint: '36', question: '1;33' }

async function play() {
  const path = process.argv[2] ?? new URL('../games/low-water.json', import.meta.url)
  const g = load(await readFile(path, 'utf8'))
  const terminal = createInterface({ input: process.stdin, output: process.stdout, terminal: !!interactive })
  let { session, lines } = start(g)
  function show(output: Line[]) {
    for (const { tone, text } of output) console.log(paint(tones[tone], text))
    const status = [g.places[session.at].name, `turn ${session.turn}`]
    if (hasCombat(g)) status.push(`${session.hp}/${g.hp} HP`, `${session.ammo} loaded`)
    const clock = deadlineStatus(g, session)
    const ending = outcomeTitle(g, session)
    if (ending) status.push(ending)
    else {
      const guard = patrolStatus(g, session)
      if (guard?.nearby) console.log(paint(guard.incoming ? '1;31' : '33', guard.label))
      if (clock?.stage?.state) status.push(paint('1;33', clock.stage.state))
      if (clock) status.push(paint(clock.remaining <= 3 ? '1;31' : '36', `${clock.name} ${clock.value} · ${clock.time}`))
      if (session.enemy?.mark) status.push(paint('1;31', 'STRIKE NEXT TURN'))
    }
    console.log(status.join(' · '))
    if (interactive) terminal.prompt()
  }
  terminal.setPrompt(paint('1;33', '› '))
  console.log(paint('1;33', 'Tick Tick'), '·', g.title.toUpperCase(), '· Type “help” for commands.')
  show(lines)
  for await (const input of terminal) {
    if (!interactive) console.log('›', input)
    if (!input.trim()) {
      if (interactive) terminal.prompt()
      continue
    }
    const result = step(g, session, input)
    if (result.quit) {
      terminal.close()
      break
    }
    session = result.session
    show(result.lines)
  }
}

play().catch(error => {
  console.error(error.message)
  process.exitCode = 1
})

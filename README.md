# Tick Tick

<img align="right" src="web/tick-tick.png" width="96" height="96" alt="">

*Take your time. It’s running out.*

Tick Tick is a turn-based text adventure engine. Write a game in a single JSON file, play it in the terminal or browser, and share it as a self-contained HTML page.

## Play

Choose an adventure at [tick-tick.com](https://tick-tick.com/) or jump straight into a game below.

Use **Games** to return to the picker and **Resume** to go back to your current turn. **Load game** opens a JSON file from your device. Starting another game or reloading the page clears your current run.

- [Low Water](https://tick-tick.com/low-water.html) gives you 18 turns to escape. The flood rises 10 cm each turn, even after the raker is gone.
- [Last Light](https://tick-tick.com/last-light.html) gives you 12 turns to save a freighter closing on the reef at 50 metres a turn. Find the key, climb the stairs, unlock the lamp room and light the lamp. There’s no combat.
- [Pier Nine](https://tick-tick.com/pier-nine.html) puts you in the boot of a moving car. You’re a private eye with 14 turns to find a way out and two red lights to make your escape.
- [Cold Orbit](https://tick-tick.com/cold-orbit.html) gives you 52 turns to escape an asteroid prison. The warden framed you for sabotaging the mine. Evade a patrol, get past a robot sentry and reach the surface during one of your friends’ two rescue passes.
- [Island of Lost Soles](https://tick-tick.com/lost-soles.html) washes you ashore on a beach littered with odd shoes. You have 48 turns to rescue a tiger cub before the poachers sail. Once the cub is safe, take your time finding a way home.

## Play locally

Use Node.js 26 for development, tests and builds. If you use nvm, run `nvm install` in the project root. Both nvm and Netlify read the version from [`.nvmrc`](.nvmrc). Node runs the TypeScript source directly. TypeScript 7 checks the code with `npm run check`.

```sh
npm ci
npm run play
```

To choose another game in the terminal or rebuild the web pages, use the corresponding command.

```sh
npm run play -- games/last-light.json
npm run play -- games/pier-nine.json
npm run play -- games/cold-orbit.json
npm run play -- games/lost-soles.json
npm run build
```

For offline play, open `dist/index.html` after building or share that file with friends. Each HTML page includes the picker, all bundled games and their pixel art.

## Your first turn

In Low Water, try `take gun` to arm yourself or `listen` to learn more about the noise. Every successful action, **including looking, listening and examining**, spends a turn and gives a living enemy a chance to respond. Take as long as you like to read the transcript. Checking inventory or your quest journal, asking for help and clarifying a command are free. The action you choose after a clarification still takes its usual turn.

While a deadline is active, the game shows how many turns remain. You can still win or complete the timed quest on the final turn. If a quest stops the countdown, keep playing to reach the goal.

| Try | What happens |
| --- | --- |
| `left`, `duck left`, `strafe left`, `go west`, `w` | Move one place west. You're facing north throughout this demo. |
| `go upstairs`, `climb the stairs`, `u`, `downstairs`, `d` | Travel between floors. |
| `examine water`, `look at the ship`, `listen` | Check the current danger or listen for sounds that change as it approaches. |
| `activate lamp`, `light the beacon`, `turn on the lamp` | Switch on the lighthouse lamp once you’re in the lamp room. |
| `search boot`, `listen`, `wait`, `climb out` | Investigate the car, follow the traffic sounds and time your escape in Pier Nine. |
| `watch guard`, `steal key`, `wear suit`, `climb ladder` | Track the patrol, pick the guard’s pocket and prepare to go outside in Cold Orbit. |
| `quests`, `quest`, `journal` | In games with quests, review the objective, completed actions and the latest success message. |
| `look left`, `look around` | Check a direction or the whole scene while standing still. |
| `examine`, `inspect the pistol` | Inspect nearby objects or a particular target. |
| `take box` | If there's more than one match, answer with a name, number or `cancel`. |
| `take all`, `get everything` | Collect everything within reach in one turn. If nothing is here, no time passes. |
| `fight`, `attack the monster` | Use a carried weapon that can hit the target. If several work, choose one for free. With none usable, punch at close range. |
| `start chainsaw`, `attack with saw`, `use saw on monster` | Start the chainsaw and strike in one turn. You need to be carrying it and within one step. |
| `shoot`, `punch` | Fire along a clear line or punch at close range. |
| `take ammo`, `take pistol` | Pick them up in either order. The ammo box stays in your inventory until you have a gun, then loads automatically. |
| `load pistol`, `reload` | Check how many rounds are loaded for free. |
| `use medkit` | Consume a carried health box to restore missing HP. |
| `unlock door with card`, `open it` | Unlock and open in separate turns, then move through the exit. |
| `search`, `search south wall` | Spend a turn checking for a concealed door. |
| `wait`, `inventory`, `help`, `restart`, `quit` | Pass a turn, check equipment, review commands or end the run. |

When a strike is announced, the enemy has committed to hitting **your current spot** on the next turn. You can move away, try to finish the fight or risk taking the hit. The terminal and browser both support command history with ↑ and ↓. The browser's exit and command buttons play their commands immediately.

In Cold Orbit, the guard display shows **current room → next room**. Keep out of both rooms when you move. If you miss the key, the guard will come round again. Once you’re out, you can wait in a side room to let the patrol pass. Watch the radio for **Clear** before you climb onto the surface.

## Write an adventure

See [AGENTS.md](AGENTS.md) for a step-by-step guide to designing a puzzle and testing its solution. You can write it yourself or use an AI assistant.

Copy [Last Light](games/last-light.json) for a simple starting point, [Low Water](games/low-water.json) for combat and hidden passages or [Island of Lost Soles](games/lost-soles.json) for [quests](#quests-and-fixed-objects). Edit the copy and load it in the browser, or run `npm run play -- games/my-game.json`. You can also save this complete two-place game as a new JSON file.

```json
{
  "version": 1,
  "title": "Shore Leave",
  "banner": "tropical-island",
  "intro": "Catch the ferry.",
  "hp": 6,
  "start": "quay",
  "goal": "ferry",
  "places": {
    "quay": {
      "name": "Quay",
      "text": "The last boarding bell rings.",
      "east": { "to": "ferry", "name": "gate", "key": "ticket" }
    },
    "ferry": { "name": "Ferry", "text": "The ropes fall away." }
  },
  "items": {
    "ticket": { "name": "paper ticket", "kind": "key", "at": "quay", "aliases": ["pass"] }
  }
}
```

Play it with `take pass`, `unlock gate`, `open it` and `east`.

- Use lowercase IDs starting with a letter. Digits, underscores and hyphens are allowed after the first letter. Players refer to names and aliases. The starting `hp` is also the healing limit.
- A place is one position. Use `north`, `east`, `south`, `west`, `up` and `down` with a destination ID for a clear path. Declare each connection once. The loader provides its reverse.
- A door needs `name` and `to`. It starts closed. Add `key` to require a particular key item or `hidden: true` to conceal the door until searched. Put a clue in the place's `text`. The engine lists objects and exits as they change.
- Each item has `name`, `at`, `kind` and optional `aliases`. A `gun` has `rounds` and `damage`. A `saw` has `damage`. Both `ammo` and `heal` have `amount`. A `key` is reusable.
- Optionally add one `enemy` with `name`, `at`, `hp` and `damage`. Optional `aliases`, `cue` (a short sound like “scraping”), `sound` (a full sentence), `warning`, `miss` and `death` customise its presentation. Sight extends two open links in a straight line. Sound travels three open links around corners.
- Set `goal` to a place ID to win on arrival. For an action in a particular room, use an object with `at`, `name`, optional `aliases` and a `success` containing `title` and `text`. The player must activate that fixed object in its room. See the lamp in [Last Light](games/last-light.json).

### Passing items

Any portable item can appear in the player’s current room by setting `at` to an object with `turn`, `duration`, `arrival` and `departure`. For example, the oil tin in [Low Water](games/low-water.json) appears after turn 5. You have three actions to take it, including the action that ends turn 8. It stays in that room until the current takes it away. Once collected, it stays in your inventory until used or handed over.

Use `"kind": "prop"` and a descriptive `text` for an object players can inspect and carry without giving it another function.

### Discovery and timing

[Pier Nine](games/pier-nine.json) combines a hidden item with a timed exit. These rules are available to other adventures.

- Give a fixed item a `hidden` message to reveal it on a search of its room. A `key` can be any tool that unlocks a door. Its optional `text` describes it on examination. A door can supply `locked`, `unlocked` and `opened` messages.
- Give deadline stages a `state` such as `Red light`. Set a door’s `during` to an object with the required `state` and a `blocked` message. The player can prepare the exit early. Crossing it requires the state shown at the start of the action. Repeat a state to allow several chances. An optional `failure.at` place ID moves the player there when time runs out.
- The top-level `commands` object maps ordinary commands to other ways of saying them. For example, `"up": ["escape", "climb out"]` gives the upward exit two names in that adventure. You can also add `commands` to a place. The engine checks local phrases first, then adventure-wide phrases. Each alias still goes through the normal action checks.
- Use **Load game** to try a new adventure. The maintainer handles adding games to the shared picker separately.

### Patrols and protective equipment

[Cold Orbit](games/cold-orbit.json) shows how to combine a patrol, a combat encounter and a timed rescue in one game file.

- A `patrol` walks a loop of place IDs in `route`, starting at the first entry. Repeat a place to pause there. Each move to a different place, including the return to the start, needs a direct path without a door. Each paid turn advances the patrol once. While it’s on patrol, ending a turn in the guard’s old or new room triggers the `caught` ending.
- For a theft, set `carries` to the ID of a visible portable item with a fixed location. The player can take it from the item’s `at` room only while the guard is in the adjacent room named by `passes`. Use `passing` to announce the opportunity and `stolen` for a successful theft. The guard keeps walking after the theft.
- For a handoff, use `until` and `waiting` instead of `carries`, `passes`, `passing` and `stolen`. Set `until` to a [quest](#quests-and-fixed-objects) that requires an item and takes place on the route. Once the player meets its requirements, the patrol waits safely at that place and displays `waiting` nearby. Completing the quest ends the patrol. An optional `resting` message appears while the patrol stays at its first stop.
- The combat enemy acts independently of the patrol. Give it `"stationary": true` to hold its position, block entry and attack only from one step away.
- An item with `"kind": "wearable"` needs a description in `text` and a message in `worn`. Put its ID in a door’s `wear` field to require the player to put it on before crossing.
- A timed door normally blocks an attempt to cross at the wrong time. To make that decision end the adventure, give `during.risk` a `title` and `text`. Use the door’s `opened` and `during.blocked` messages to warn the player before they commit.

### Quests and fixed objects

Use a quest for an action that changes the world once per run. The player can complete several quests on the way to the final `goal`. Save this example as `games/dispatch.json`. The player has four turns to wrap a parcel before the packing machine loses power. After that, they can take their time delivering it and finding the van keys.

```json
{
  "version": 1, "title": "Dispatch", "hp": 1, "start": "bay",
  "intro": "Wrap the parcel before the battery dies, deliver it and start the van.",
  "goal": {
    "at": "bay", "name": "van", "key": "keys", "locked": "The keys are in the store.",
    "success": { "title": "Away", "text": "You drive home." }
  },
  "places": {
    "bay": {
      "name": "Loading bay", "north": "yard",
      "text": "A phone hangs beside the packing machine. A sign warns you to stay out of the yard without a parcel.",
      "commands": { "print label": ["run printer"] }
    },
    "yard": {
      "name": "Yard", "north": "store", "text": "The porter holds out a hand for the parcel.",
      "commands": { "give parcel": ["hand parcel to porter"] }
    },
    "store": { "name": "Store", "requires": { "quest": "deliver", "blocked": "Deliver the parcel first." } }
  },
  "items": {
    "phone": { "at": "bay", "kind": "fixture", "name": "phone", "text": "A recorded voice says “Print a label, then wrap the parcel.”" },
    "box": { "at": { "quest": "wrap" }, "kind": "prop", "name": "parcel", "text": "Addressed to the porter." },
    "keys": { "at": "store", "kind": "key", "name": "set of van keys", "aliases": ["keys"] }
  },
  "quests": {
    "print": { "at": "bay", "command": "print label", "text": "Label ready. Wrap the parcel now." },
    "wrap": {
      "at": "bay", "command": "wrap parcel", "after": "print", "blocked": "Print a label first.",
      "text": "The machine seals the parcel. Give it to the porter in the yard.",
      "roomText": "The machine is idle. The van stands under the awning."
    },
    "deliver": {
      "at": "yard", "command": "give parcel", "item": "box", "consume": true,
      "text": "The porter signs for the parcel and points you towards the van keys in the store.",
      "roomText": "The porter has gone inside."
    }
  },
  "patrol": {
    "name": "porter", "route": ["store", "store", "yard"], "until": "deliver",
    "resting": "Porter on break in the store.", "waiting": "Porter waiting in the yard. Safe to approach.",
    "caught": { "title": "Turned away", "text": "The porter sends you home empty-handed." }
  },
  "deadline": {
    "name": "Battery", "turns": 4, "step": -1, "unit": "min", "until": "wrap",
    "failure": { "title": "Flat battery", "text": "The packing machine shuts down." }
  }
}
```

From the project root, try this ten-turn solution.

```sh
printf '%s\n' 'use phone' 'run printer' 'wrap parcel' quests north 'hand parcel to porter' north 'take keys' south south 'start van' | npm run play -- games/dispatch.json
```

Wrapping the parcel on turn three stops the countdown and makes the porter safe to approach. The free `quests` command shows the two completed actions. Handing over the parcel on turn five ends the patrol and lets you enter the store.

| Field | How to use it |
| --- | --- |
| `quests.<id>.at`, `command`, `text` | Supply the place ID, the whole command and the message shown on success. The first success takes one turn. Blocked attempts and repeats are free. |
| `after`, `item`, `blocked` | Set `after` to a quest ID and `item` to a portable item ID. Both are optional. The player must finish any named quest and carry or wear any named item. Use `blocked` to hint at what’s missing. |
| `consume` | Set to `true` to remove the required item on success. Otherwise the player keeps it. |
| `roomText` | Replace the room description on `look` and later visits. The most recent completed quest in that room with `roomText` takes precedence. |
| `items.<id>.at` | Use `{ "quest": "wrap" }` to award a portable item immediately on completion. The usual pickup rules apply. A reward can’t also have `hidden`. |
| `places.<id>.requires` | Set `quest` and `blocked` to restrict entry from every direction until the quest succeeds. |
| `goal.key`, `goal.locked` | Require a carried item of kind `key` for a final action and optionally give a hint when it’s missing. |

**Choose distinct commands.** The parser expands a room or game alias once, then checks quests in the current room before ordinary actions. Use `commands` for whole phrases such as `hand parcel to porter`. Item aliases alone won’t change a quest phrase. Case, punctuation and articles don’t distinguish `Give the parcel!` from `give parcel`. The loader reserves `quest`, `quests`, `journal`, `help`, `restart`, `quit`, `inventory` and `cancel`.

**Check the route.** The loader rejects circular dependencies through `after` and quest rewards. Play through the map too. For example, putting the parcel behind the door it opens would leave the player stuck.

**Use a fixture for a repeatable interaction.** Give a fixed object or character `kind: "fixture"`, a place ID in `at` and a response in `text`. Mention it in the room description. Players can examine or use it there, but can’t take it. The phone in Dispatch and the telescope in [Island of Lost Soles](games/lost-soles.json) work this way.

### Set a deadline

Add an optional `deadline` to the top level of a game. This example gives the player six turns to reach the ferry in Shore Leave.

```json
{
  "name": "Boarding time",
  "turns": 6,
  "step": -1,
  "unit": "min",
  "stages": [
    { "turn": 4, "text": "The deckhand casts off the bow line.", "sound": "The engines rumble." }
  ],
  "failure": { "title": "Ferry missed", "text": "The ferry pulls away from the quay." }
}
```

- A positive `step` increases the reading from zero. A negative one counts down to zero. The number of available turns comes from `turns`. Without a deadline, play can continue indefinitely.
- Set `deadline.until` to a quest ID to stop the clock when the player completes that quest, even on the final turn. Other actions and hazards continue. Once the clock stops there’s no active stage, so make sure the remaining route doesn’t depend on a door’s `during.state`.
- Optional `stages` give a message on the specified turn. Start at zero for an opening message. Use increasing turn numbers below the limit. The current stage supplies the description for `examine` and its optional `sound` for `listen` when no enemy can be heard. Add `aliases` alongside `name` for more ways to refer to the danger.
- Finishing the objective wins before the deadline or an incoming strike. Otherwise expiry ends the game with the `failure` message. Add `"fatal": true` to set health to zero on expiry. Play through the route to check that the deadline allows enough time.
- The harbour banner shows rising water with a positive step. With a negative step, the lighthouse banner shows an approaching ship and lights up on success. The artwork advances only on game turns.

### Choose a pixel-art banner

Click the picture icon in the bottom-right corner of the banner to try a new scene. **Done** returns to the same turn. Your selection survives a restart of that adventure. **Download JSON** saves a new copy of the adventure with your choice. Loading that copy starts a fresh game.

You can also set the optional top-level `banner` field directly, as in `"banner": "asteroid-mine"`. Each scene is drawn locally in the browser. The page needs no separate images or network connection.

| Value | Scene |
| --- | --- |
| `harbour` | Low Water's original harbour at dusk. Used when the field is omitted. |
| `lighthouse` | Last Light's stormy coast and a freighter signalling offshore. |
| `asteroid-mine` | A mining rig beneath a ringed planet. |
| `noir-city` | A rain-soaked skyline and a neon hotel sign. |
| `tropical-island` | A sailboat in a turquoise lagoon. |
| `tiger-adventure` | A tiger in the jungle beside a ruined temple. |

### Automatic item combinations

After a pickup, [pickup.ts](src/engine/pickup.ts) checks the whole inventory for a tool and a matching supply. The `consumeWith` helper keeps the tool, applies the effect once per supply and removes the used supplies. Single pickups and `take all` follow the same rule.

The first rule pairs `gun` with `ammo` by kind. Changing an item's ID, name, location or quantity in JSON requires no code change. All guns share one loaded round count. To introduce a different effect, such as fitting batteries to a torch, add its item kinds and a pairing rule in the engine. The parser and both interfaces can keep using the existing pickup commands.

## Contribute

See [CONTRIBUTING.md](CONTRIBUTING.md) for setup and pull requests. Game contributions contain just one JSON file. Platform changes must preserve every existing game. If a game needs a new platform feature, [open an issue](https://github.com/davesag/tick-tick/issues/new) first so we can discuss it.

## Develop

| Command | Purpose |
| --- | --- |
| `npm run check` | Check TypeScript. |
| `npm test` | Run the engine and CLI scenarios. |
| `npx playwright install chromium` | Install the test browser if needed. |
| `npm run test:web` | Build the picker and direct pages, play offline in Chromium and check narrow layouts. |

The engine lives in [src/engine](src/engine). [world.ts](src/engine/world.ts) defines and validates the file format. [scene.ts](src/engine/scene.ts) derives what's visible, audible and reachable. [parser.ts](src/engine/parser.ts) resolves commands against those objects. [game.ts](src/engine/game.ts) applies actions and enemy responses.

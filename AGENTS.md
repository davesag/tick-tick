# Creating a Tick Tick adventure

Keep each adventure playable from a single `games/<slug>.json` file in both the CLI and the offline browser. Use a short lowercase filename with hyphens. Reserve `index` for the picker.

Follow [CONTRIBUTING.md](CONTRIBUTING.md). A game contribution changes only the game's JSON file. If a proposed game needs a new platform feature, describe the gap and help the contributor [open a GitHub issue](https://github.com/davesag/tick-tick/issues/new) for discussion before implementing it. Keep any resulting platform work in a separate PR and preserve compatibility with all existing games.

## Design the puzzle

1. Write down the player's goal, what changes each turn, and a winning sequence of commands. Count actions before choosing a deadline. Leave time to follow clues and recover from a mistake.
2. Give each obstacle a clue the player can discover before committing. Make the opening objective clear in one sentence. Keep room descriptions short and let the engine list exits, items and threats. Give objects mentioned in the story natural names and aliases.
3. Pick a starting point from the existing games.

| Example | Mechanics to reuse |
| --- | --- |
| [Last Light](games/last-light.json) | Keys, stairs and a fixed object the player must activate |
| [Pier Nine](games/pier-nine.json) | One-room puzzle, hidden tool, command synonyms and timed exits |
| [Low Water](games/low-water.json) | Combat, consumables, passing items and a secret route |
| [Cold Orbit](games/cold-orbit.json) | Patrols, a stationary enemy, wearable gear and risky rescue windows |
| [Island of Lost Soles](games/lost-soles.json) | Linked quests, item rewards, a patrol that accepts a handoff and a rescue deadline |

Use [the authoring reference](README.md#write-an-adventure) for details. [world.ts](src/engine/world.ts) defines the strict schema and validates references. Keep story-specific names, commands and outcomes in JSON.

## Build a playable file

To try the example, save this JSON as `games/night-tram.json`. For a new adventure, adapt the structure to the requested story and choose its own slug.

```json
{
  "version": 1,
  "title": "Night Tram",
  "banner": "noir-city",
  "intro": "Find your pass and catch the last tram home.",
  "hp": 1,
  "start": "stop",
  "goal": "tram",
  "places": {
    "stop": {
      "name": "Tram stop",
      "text": "A corner of blue plastic sticks out from under the timetable.",
      "commands": {
        "search": ["lift timetable", "look under timetable"],
        "unlock gate with pass": ["tap pass", "swipe card"],
        "east": ["board tram", "get aboard"]
      },
      "east": {
        "to": "tram", "name": "gate", "key": "pass",
        "locked": "The reader needs a travel pass.",
        "opened": "The gate clicks open. Board the tram when it stops.",
        "during": { "state": "Stopped", "blocked": "Wait for the tram to stop." }
      }
    },
    "tram": { "name": "Night tram", "text": "The doors hiss shut. Your street is the next stop." }
  },
  "items": {
    "pass": {
      "name": "travel pass", "aliases": ["card", "ticket", "blue plastic"], "kind": "key", "at": "stop",
      "hidden": "You lift the timetable and find your blue travel pass."
    }
  },
  "deadline": {
    "name": "Departure", "turns": 8, "step": -1, "unit": "min",
    "stages": [
      { "turn": 0, "state": "Approaching", "text": "A bell rings in the distance." },
      { "turn": 5, "state": "Stopped", "text": "The tram stops. You can board now." }
    ],
    "failure": { "title": "Stranded", "text": "The last tram rattles away." }
  }
}
```

- Start IDs with a lowercase letter and use lowercase letters, digits, hyphens and underscores. Declare each connection once. The loader creates the reverse exit. Use place IDs for destinations and item IDs for keys. Unlocking, opening and crossing are separate actions.
- Use `hidden: true` for a concealed door and a discovery message in `hidden` for a concealed item. Give players a reason to search. Test `take all` before and after the discovery.
- A place ID as `goal` wins on entry. For a final action, use a goal object with `at`, `name` and `success`, as in Last Light. Add `goal.key` and a `goal.locked` hint if the player needs a particular key.
- For a repeatable clue, give an item `"kind": "fixture"`, a place ID in `at` and a response in `text`. Mention the object or character in the room description. Players can examine or use it there, but can’t take it.
- Use `aliases` for nouns. Map a normal command to whole alternative phrases in `commands`. The parser checks the current room first, then the whole game, and expands once. Try the verbs suggested by the prose.
- Movement, `look`, `listen`, `examine`, `search` and `wait` cost a turn. Help, inventory, rejected commands and clarification prompts are free. A timed door checks the state **before** the action. A winning action can use the final turn.
- Give deadline stages increasing turn numbers below `deadline.turns`. A stage's `state` must match the door's `during.state` exactly to allow crossing. Warn players about any fatal choice before they make it.
- Choose a `banner` from [the banner list](README.md#choose-a-pixel-art-banner). Titles of 5–13 characters using A–Z and spaces get pixel lettering. Other titles use the fallback font.

## Add quests

Use a quest for an action that changes the world once per run. Plan what the player can do before and after each step. Keep the win condition in `goal`. The [playable Dispatch example](README.md#quests-and-fixed-objects) shows how the following pieces fit together.

1. Add a top-level `quests` object keyed by quest ID. Each entry needs a place ID in `at`, a whole `command` such as `give parcel` and a success message in `text`. Give the player a clue in the room. Add synonyms such as `hand parcel to porter` to the room’s `commands` map.
2. Use `after` for a prerequisite quest ID and `item` for the ID of an item the player must carry or wear. The player must meet every requirement you set. Write a helpful `blocked` message. Set `consume: true` to remove the item on success.
3. Put rewards in `items`. For example, `"at": { "quest": "wrap" }` puts the item straight into inventory when `wrap` succeeds. Use `roomText` on a quest to update its room and `"requires": { "quest": "deliver", "blocked": "Deliver the parcel first." }` on a destination to restrict entry.
4. For a timed task, set `deadline.until` to its quest ID. Count turns to that task and to the final goal separately. For a [patrol handoff](README.md#patrols-and-protective-equipment), set `patrol.until` to the ID of an item quest on its route and supply `waiting` in place of the theft fields. The patrol waits safely when the requirements are met and ends on delivery.

Check that every prerequisite is reachable. A quest can strand the player if its reward is needed to reach the room where they earn it. Give each quest a distinct command in its room. A matching quest takes precedence over a normal action, even after completion.

## Playtest and submit

Use Node.js 26. Run `npm ci` on a fresh checkout. Play with `npm run play -- games/<slug>.json` or **Load game** on an existing HTML page. This command replays Night Tram from the project root.

```sh
printf '%s\n' 'lift timetable' 'take it' 'tap pass' 'open it' wait 'board tram' | npm run play -- games/night-tram.json
```

Expect an escape in six turns. Try boarding before the wait, winning on turn eight and waiting until stranded. A successful load alone cannot prove the puzzle is solvable.

For a game PR, play the actual JSON file with `npm run play -- games/<slug>.json`. Check the win, timing boundaries, blocked actions, alternative phrases, failure and restart where applicable. For an offline browser check, run `npm run build`, open `dist/index.html` and use **Load game**. Leave the picker, code, tests and docs unchanged.

For a quest, try the command too early, complete it through a synonym, then repeat it. Only the first success should spend a turn or grant rewards. Check `quests` and `inventory` for free, then use `look` to verify the changed room. Test entry and patrol behaviour before and after the handoff. If a quest stops the clock, try completing it on the last turn and waiting instead. Verify that `restart` clears progress.

Report the game file, how to play it, the verified winning turn count and any checks you could not run. Keep spoilers out of player-facing instructions.

## Maintainer workflow for the picker

Only follow these steps when the maintainer asks to bundle a game. Keep this work separate from the contributor's game PR.

1. Add the slug without `.json` to the list in [scripts/build.ts](scripts/build.ts). Add the direct page link and a spoiler-free description to the README. Leave generated `dist/` files out of version control.
2. In [tests/game.test.ts](tests/game.test.ts), load the actual file and use `run('command/command', game)` with your solution. Assert the outcome and turn count. Test blocked actions, natural alternative phrases, failure and restart. For quests, check prerequisites, one-time rewards and any deadline or patrol changes.
3. Update the picker count in [tests/browser.ts](tests/browser.ts) and exercise the new `Play <title>` button. Check the direct page, narrow screens and whether the suggested actions make sense.
4. Run `npm run check`, `npm test` and `npm run test:web`. The last command builds all offline pages and runs Chromium. Install the browser with `npx playwright install chromium` if needed.

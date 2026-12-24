# Contributing to Tick Tick

Thanks for taking the time to play and build Tick Tick. I welcome two kinds of pull request.

- **Games** change one JSON file in `games/`. No code changes.
- **Platform changes** improve the engine, CLI or web app. They must keep every existing game working.

**If your game needs a new platform feature, [open a GitHub issue](https://github.com/davesag/tick-tick/issues/new) first** so we can discuss it before you start coding. Describe what the player should be able to do, give an example command and explain what you expect to happen. If we go ahead, submit the platform change and the game as separate pull requests.

## Get a local copy

Fork [davesag/tick-tick](https://github.com/davesag/tick-tick) on GitHub, then clone your fork. Use Node.js 26 and Git 2.30 or later for this [SHA-256 repository](https://docs.github.com/en/repositories/creating-and-managing-repositories/about-repositories#about-sha-256-repositories). Replace `YOUR-USERNAME` with your GitHub username and choose a branch name for your change.

```sh
git clone https://github.com/YOUR-USERNAME/tick-tick.git
cd tick-tick
git switch -c my-contribution
npm ci
```

## Contribute a game

You can write a game yourself or use an AI assistant. The [authoring guide](AGENTS.md) includes a playable example, and the [README](README.md#write-an-adventure) explains the game format. Here’s a prompt you can adapt.

> Read AGENTS.md and CONTRIBUTING.md. Create an adventure about catching the last cable car off a mountain. Give the player ten turns to return a lost radio to the operator. Completing that quest stops the countdown and lets the player board. Use only existing mechanics. Change only games/last-car.json. Play through a win and a loss, then tell me how many turns the handoff and the full solution took.

You can build [quests](AGENTS.md#add-quests) entirely in JSON. Try the [Dispatch walkthrough](README.md#quests-and-fixed-objects) for a small example or see [Island of Lost Soles](games/lost-soles.json) for a longer adventure.

Play the game yourself, too. In the terminal, substitute your own filename in this command.

```sh
npm run play -- games/last-car.json
```

For the browser, run `npm run build`, open `dist/index.html` and choose **Load game** to open your JSON file. A new game won’t appear in the picker automatically.

For a quest, try skipping a step, repeating it and checking `quests` between actions. Check that rewards arrive once and that `restart` clears the journal. If a quest stops the countdown, test success on the last turn and failure if you wait instead.

Include **only the game’s JSON file** in your pull request. Leave the picker, tests, documentation, artwork and generated pages out of it. In the description, tell me what the player is trying to do and how you tested it. You can put a winning sequence inside a collapsible spoiler.

## Contribute to the platform

Keep existing games playable without editing their files. Check that their commands, turn costs and winning routes still work in the terminal and browser. Add a regression test for the behaviour you change and run the checks from the project root.

```sh
npm run check
npm test
npm run test:web
```

If Chromium is missing, run `npx playwright install chromium` and retry the browser tests. Mention what you tested and link any relevant issue in your pull request.

## Send a pull request

Review your changes, commit them on your branch and push it to your fork with `git push -u origin HEAD`. Open a pull request against `main` in [davesag/tick-tick](https://github.com/davesag/tick-tick/compare).

I’ll review and merge pull requests in the fullness of time. Thanks for your patience!

Dave

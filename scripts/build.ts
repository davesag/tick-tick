import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { build } from 'esbuild'
import { load } from '../src/engine/game.ts'

// Keep the public selection explicit. Other local files can still be played via Load game.
const games: Record<string, string> = {}
for (const game of ['low-water', 'last-light', 'pier-nine', 'cold-orbit']) {
  const json = await readFile(`games/${game}.json`, 'utf8')
  load(json)
  games[game] = json
}

const { outputFiles } = await build({
  entryPoints: ['web/app.ts'],
  platform: 'browser',
  target: 'es2022',
  bundle: true,
  minify: true,
  write: false,
  define: { ADVENTURES: JSON.stringify(games) }
})
const js = outputFiles[0].text.replace(/<\/script/gi, '<\\/script')
const css = await readFile('web/style.css', 'utf8')
const template = (await readFile('web/template.html', 'utf8'))
  .replace('/* CSS */', () => css)
  .replace('/* GAME */', () => js)

await mkdir('dist', { recursive: true })
for (const game of ['', ...Object.keys(games)]) {
  const path = `dist/${game || 'index'}.html`
  await writeFile(path, template.replace('data-start=""', `data-start="${game}"`))
  console.log('Built', path)
}

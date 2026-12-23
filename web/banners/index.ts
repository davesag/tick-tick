import { banners, type Banner } from '../../src/engine/world.ts'
import { pixels, type Pixels } from './pixels.ts'
import { harbour } from './harbour.ts'
import { lighthouse } from './lighthouse.ts'
import { asteroidMine, shuttle } from './asteroid-mine.ts'
import { noirCity, trafficLight } from './noir-city.ts'
import { tropicalIsland } from './tropical-island.ts'
import { tigerAdventure } from './tiger-adventure.ts'

const scenes: Record<Banner, (p: Pixels, progress?: number) => void> = {
  harbour, lighthouse, 'asteroid-mine': asteroidMine, 'noir-city': noirCity,
  'tropical-island': tropicalIsland, 'tiger-adventure': tigerAdventure
}

export function drawBanner(canvas: HTMLCanvasElement, name: Banner, progress?: number, signal?: boolean) {
  const p = pixels(canvas)
  scenes[name](p, progress)
  if (name === 'noir-city' && signal !== undefined) trafficLight(p, signal)
  if (name === 'asteroid-mine' && signal) shuttle(p)
  // Leave the left side quiet behind the title and opening text.
  const { ctx, w, h, box } = p
  const shade = ctx.createLinearGradient(0, 0, 350, 0)
  shade.addColorStop(0, '#07141dfc')
  shade.addColorStop(0.46, '#07141de5')
  shade.addColorStop(1, '#07141d00')
  box(0, 0, w, h, shade)
}

const panorama = document.querySelector<HTMLCanvasElement>('.banner canvas')!
const gallery = document.querySelector<HTMLDialogElement>('#gallery')!
const choices = document.getElementById('scenes')!
let selected: Banner
let live: Banner | undefined
let progress: number | undefined
let signal: boolean | undefined
let source: string

function select(name: Banner) {
  selected = name
  panorama.dataset.banner = name
  drawBanner(panorama, name, name === live ? progress : undefined, signal)
  for (const button of choices.querySelectorAll('button')) {
    button.setAttribute('aria-pressed', String(button.value === name))
  }
}

export function setBanner(name: Banner, json: string, step?: number) {
  source = json
  // The harbour tracks a rising gauge. The lighthouse tracks a closing distance.
  live = step === undefined ? undefined : step > 0 ? 'harbour' : 'lighthouse'
  progress = undefined
  signal = undefined
  select(name)
}

// Gallery thumbnails and alternative artwork stay still while the game is in progress.
export function updateBanner(fraction?: number, ready?: boolean) {
  if (progress === fraction && signal === ready) return
  if ((selected === 'noir-city' || selected === 'asteroid-mine') && signal !== ready) drawBanner(panorama, selected, undefined, ready)
  signal = ready
  progress = fraction
  if (selected === live) drawBanner(panorama, selected, progress)
}

document.getElementById('art')!.onclick = () => {
  if (!choices.childElementCount) {
    for (const name of banners) {
      const button = document.createElement('button')
      button.value = name
      button.setAttribute('aria-pressed', String(name === selected))
      const preview = document.createElement('canvas')
      preview.setAttribute('aria-hidden', 'true')
      drawBanner(preview, name)
      const label = document.createElement('span')
      label.textContent = name[0].toUpperCase() + name.slice(1).replaceAll('-', ' ')
      button.setAttribute('aria-label', label.textContent)
      button.append(preview, label)
      button.onclick = () => select(name)
      choices.append(button)
    }
  }
  gallery.showModal()
}

document.getElementById('done')!.onclick = () => gallery.close()
document.getElementById('download')!.onclick = () => {
  // Export the author's file, excluding derived exits, doors and session state.
  const data = JSON.parse(source)
  data.banner = selected
  const json = JSON.stringify(data, null, 2) + '\n'
  const link = document.createElement('a')
  link.href = URL.createObjectURL(new Blob([json], { type: 'application/json' }))
  const title = data.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
  link.download = `${title || 'adventure'}-${selected}.json`
  link.click()
  setTimeout(() => URL.revokeObjectURL(link.href), 1000)
}

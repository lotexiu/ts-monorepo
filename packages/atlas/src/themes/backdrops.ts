import { ColorUtils, PALETTES_TYPES, PathBuilder, Random, SketchUtils } from '@lotexiu/typescript'
import type { TThemeMode } from '@lotexiu/typescript'
import { followAccent } from './accent'
import { isOverWallpaper } from '../render/wallpaper-pointer'
import { clockFrameMarkup, decoFrameMarkup, inkFrameMarkup, stainedFrameMarkup } from './scenic-frames'

export type TCanvasBackdrop = { readonly kind: 'canvas'; readonly program: string; readonly interactive: boolean; readonly wrapperClass?: string; readonly opacity?: number }

export type TMarkupBackdrop = { readonly kind: 'markup'; readonly markup: string; readonly parallax: boolean }

export type TBackdrop = TCanvasBackdrop | TMarkupBackdrop

const CUTOUT_VIEW = { width: 1600, height: 900 }
const PARALLAX_PIXELS = 14
const CUTOUT_LAYERS = [
	{ seed: 'far', palette: PALETTES_TYPES.Light.BABY_BLUE, base: 520, height: 150, depth: 0.3, tone: { dark: 34, light: 78 } },
	{ seed: 'middle', palette: PALETTES_TYPES.Light.MINT, base: 640, height: 130, depth: 0.6, tone: { dark: 40, light: 72 } },
	{ seed: 'near', palette: PALETTES_TYPES.Light.LIME, base: 760, height: 100, depth: 1, tone: { dark: 34, light: 66 } },
] as const
const CLOUDS = [{ x: 230, y: 170, scale: 1 }, { x: 960, y: 110, scale: 1.3 }, { x: 1350, y: 250, scale: 0.8 }]
const CREASES = `<svg xmlns='http://www.w3.org/2000/svg' width='1100' height='750'><filter id='paper' x='0' y='0' width='100%' height='100%'><feTurbulence type='fractalNoise' baseFrequency='0.006 0.009' numOctaves='5' seed='11' stitchTiles='stitch'/><feDiffuseLighting lighting-color='white' surfaceScale='9' diffuseConstant='1.15'><feDistantLight azimuth='225' elevation='55'/></feDiffuseLighting></filter><rect width='100%' height='100%' filter='url(%23paper)'/></svg>`
const CREASES_ADDRESS = `url("data:image/svg+xml;utf8,${CREASES.replaceAll('<', '%3C').replaceAll('>', '%3E').replaceAll("'", '%27')}")`
const DOODLES = [
	{ seed: 'star', left: '8%', top: '14%', width: 120, height: 90, points: [[60, 8], [74, 80], [12, 34], [108, 34], [34, 82], [60, 8]] },
	{ seed: 'arrow', left: '78%', top: '12%', width: 150, height: 80, points: [[10, 60], [60, 22], [132, 34], [110, 14], [132, 34], [106, 52]] },
	{ seed: 'house', left: '72%', top: '66%', width: 130, height: 120, points: [[20, 110], [20, 55], [65, 12], [110, 55], [110, 110], [20, 110]] },
	{ seed: 'wave', left: '14%', top: '74%', width: 200, height: 60, points: [[6, 30], [40, 10], [72, 50], [108, 10], [140, 50], [174, 10], [194, 30]] },
] as const

const canvas = (program: string, interactive = false, wrapperClass?: string, opacity?: number): TCanvasBackdrop => ({ kind: 'canvas', program, interactive, wrapperClass, opacity })
const markup = (content: string, parallax = false): TMarkupBackdrop => ({ kind: 'markup', markup: content, parallax })

function hillPath(seed: string, base: number, height: number): string {
	const random = new Random(seed)
	const points = Array.from({ length: 9 }, (_unused, index) => ({ x: -100 + index * 225, y: base - random.uniform() * height }))
	return `${PathBuilder.curve(points)}L${CUTOUT_VIEW.width + 100} ${CUTOUT_VIEW.height + 100}L-100 ${CUTOUT_VIEW.height + 100}Z`
}

function doodleMarkup(doodle: (typeof DOODLES)[number]): string {
	const drawings = SketchUtils.variants(3, { seed: doodle.seed }, (options) => doodle.points.slice(1).map(([x, y], index) => SketchUtils.line({ x: doodle.points[index][0], y: doodle.points[index][1] }, { x, y }, { ...options, segmentLength: 22, jitter: 1.5, seed: `${options.seed}:${index}` })).join(''))
	const paths = drawings.map((drawing) => `<svg width="${doodle.width}" height="${doodle.height}"><path d="${drawing}" fill="none" stroke="var(--text-on-background)" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" /></svg>`).join('')
	return `<div class="boil" style="position: absolute; left: ${doodle.left}; top: ${doodle.top}; width: ${doodle.width}px; height: ${doodle.height}px; opacity: 0.6">${paths}</div>`
}

function sketchMarkup(): string {
	return `<div class="bg-sketch"><div class="bg-sketch-creases" style='background-image: ${CREASES_ADDRESS}'></div><div class="bg-sketch-lines"></div>${DOODLES.map(doodleMarkup).join('')}</div>`
}

function cutoutMarkup(mode: TThemeMode): string {
	const view = `0 0 ${CUTOUT_VIEW.width} ${CUTOUT_VIEW.height}`
	const clouds = CLOUDS.map((cloud) => `<path transform="translate(${cloud.x} ${cloud.y}) scale(${cloud.scale})" d="M0 40c-34 0-34-48 2-46 2-36 58-44 68-10 22-24 66-6 54 20 34-4 40 36 6 36z" fill="#fffdf5" opacity="${mode === 'dark' ? 0.55 : 0.95}" />`).join('')
	const sky = `<svg data-depth="0.15" viewBox="${view}" preserveAspectRatio="xMidYMid slice"><circle cx="1200" cy="220" r="86" fill="${mode === 'dark' ? '#f4f1d0' : '#ffd43b'}" stroke="#fffdf5" stroke-width="10" />${clouds}</svg>`
	const hills = CUTOUT_LAYERS.map((layer) => `<svg data-depth="${layer.depth}" viewBox="${view}" preserveAspectRatio="xMidYMid slice"><path d="${hillPath(layer.seed, layer.base, layer.height)}" fill="${followAccent(ColorUtils.toHex(layer.palette.get(layer.tone[mode])))}" stroke="#fffdf5" stroke-width="12" stroke-linejoin="round" /></svg>`).join('')
	return `<div class="bg-cutout">${sky}${hills}</div>`
}

export function backdropOf(identifier: string | undefined, mode: TThemeMode): TBackdrop | undefined {
	switch (identifier) {
		case 'aurora': return canvas('background:aurora')
		case 'terminal': return canvas('background:terminal', false, undefined, 0.55)
		case 'ocean':
		case 'space':
		case 'sakura':
		case 'rain':
		case 'forest':
		case 'ink':
		case 'deco':
		case 'clock':
		case 'contour':
		case 'stained':
		case 'vaporwave': return canvas(`background:${identifier}`, true)
		case 'glass': return canvas('background:glass', true, 'bg-glass')
		case 'neon': return markup('<div class="bg-neon"><div class="bg-neon-sun"></div><div class="bg-neon-grid"></div></div>')
		case 'paper': return markup('<div class="bg-paper"></div>')
		case 'brutal': return markup('<div class="bg-brutal"><span class="bg-brutal-shape bg-brutal-circle"></span><span class="bg-brutal-shape bg-brutal-square"></span><span class="bg-brutal-shape bg-brutal-triangle"></span></div>')
		case 'retro': return markup('<div class="bg-retro"></div>')
		case 'pixel': return markup('<div class="bg-pixel"></div>')
		case 'clay': return markup('<div class="bg-clay"></div>')
		case 'blueprint': return canvas('background:blueprint', false, 'bg-blueprint')
		case 'sketch': return markup(sketchMarkup())
		case 'cutout': return markup(cutoutMarkup(mode), true)
		default: return undefined
	}
}

export function followParallax(root: HTMLElement): () => void {
	let frame = 0
	const follow = (event: PointerEvent) => {
		if (event.buttons !== 0 || !isOverWallpaper(event)) return
		cancelAnimationFrame(frame)
		frame = requestAnimationFrame(() => {
			if (document.documentElement.dataset.animated === 'false') return
			const offset = (event.clientX / window.innerWidth - 0.5) * -PARALLAX_PIXELS * 2
			for (const layer of root.querySelectorAll<SVGElement>('[data-depth]')) layer.style.transform = `translateX(${offset * Number(layer.dataset.depth)}px)`
		})
	}
	window.addEventListener('pointermove', follow, { passive: true })
	return () => {
		cancelAnimationFrame(frame)
		window.removeEventListener('pointermove', follow)
	}
}

const CUTOUT_INSET = 2
const CUTOUT_BORDER = 8
const CUTOUT_SHADOW_OFFSET = 8
const SKETCH_INSET = 6

function cutoutFrameMarkup(width: number, height: number, seed: string): string {
	const outer = { x: CUTOUT_INSET, y: CUTOUT_INSET, width: Math.max(0, width - CUTOUT_INSET * 2 - CUTOUT_SHADOW_OFFSET), height: Math.max(0, height - CUTOUT_INSET * 2 - CUTOUT_SHADOW_OFFSET) }
	const inner = { x: outer.x + CUTOUT_BORDER, y: outer.y + CUTOUT_BORDER, width: Math.max(0, outer.width - CUTOUT_BORDER * 2), height: Math.max(0, outer.height - CUTOUT_BORDER * 2) }
	const edge = SketchUtils.shape(outer, { seed, jitter: 2.2, segmentLength: 16 })
	const sheet = SketchUtils.shape(inner, { seed: `${seed}:sheet`, jitter: 1, segmentLength: 30 })
	return `<svg class="window-frame-art" width="${width}" height="${height}" aria-hidden="true"><path d="${edge}" fill="rgba(20, 10, 40, 0.35)" transform="translate(${CUTOUT_SHADOW_OFFSET} ${CUTOUT_SHADOW_OFFSET})" /><path d="${edge}" fill="#fffdf5" /><path d="${sheet}" fill="var(--surface)" /></svg>`
}

function sketchFrameMarkup(width: number, height: number, seed: string): string {
	const rectangle = { x: SKETCH_INSET, y: SKETCH_INSET, width: Math.max(0, width - SKETCH_INSET * 2), height: Math.max(0, height - SKETCH_INSET * 2) }
	const drawings = SketchUtils.variants(3, { seed }, (options) => JSON.stringify([
		SketchUtils.shape(rectangle, { ...options, jitter: 1.8, segmentLength: 60 }),
		SketchUtils.rectangle(rectangle, { ...options, jitter: 1.7, overshoot: 5 }),
		SketchUtils.rectangle(rectangle, { ...options, jitter: 2.6, overshoot: 3, seed: `${options.seed}:second` }),
		SketchUtils.line({ x: rectangle.x + 6, y: SKETCH_INSET + 38 }, { x: rectangle.x + rectangle.width - 6, y: SKETCH_INSET + 38 }, options),
	]))
	const layers = drawings.map((drawing) => {
		const [fill, stroke, shade, divider] = JSON.parse(drawing) as string[]
		return `<svg width="${width}" height="${height}"><path d="${fill}" fill="var(--surface)" /><g fill="none" stroke="var(--outline)" stroke-linecap="round"><path d="${stroke}" stroke-width="2.2" /><path d="${shade}" stroke-width="1" opacity="0.55" /><path d="${divider}" stroke-width="1.6" /></g></svg>`
	}).join('')
	return `<div class="window-frame-art boil" aria-hidden="true">${layers}</div>`
}

export function frameMarkup(identifier: string | undefined, width: number, height: number, seed: string): string | undefined {
	if (identifier === 'cutout') return cutoutFrameMarkup(width, height, seed)
	if (identifier === 'sketch') return sketchFrameMarkup(width, height, seed)
	if (identifier === 'ink') return inkFrameMarkup(width, height, seed)
	if (identifier === 'clock') return clockFrameMarkup(width, height, seed)
	if (identifier === 'deco') return decoFrameMarkup(width, height, seed)
	if (identifier === 'stained') return stainedFrameMarkup(width, height, seed)
	return undefined
}

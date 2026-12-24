import type { TCanvasContext, TCanvasSettings } from '@lotexiu/dom'
import { describeHex, shiftColors } from '../color-shift'
import { isLightMode } from './mode'

export type TSurface = { readonly canvas: HTMLCanvasElement | OffscreenCanvas; readonly context: TCanvasContext }

const GLOW_STEPS = 8

export type TSceneMode = 'dark' | 'light'

export function createSurface(width: number, height: number): TSurface {
	const pixelWidth = Math.max(1, Math.round(width))
	const pixelHeight = Math.max(1, Math.round(height))
	if (typeof OffscreenCanvas !== 'undefined') {
		const canvas = new OffscreenCanvas(pixelWidth, pixelHeight)
		return { canvas, context: canvas.getContext('2d')! }
	}
	const canvas = document.createElement('canvas')
	canvas.width = pixelWidth
	canvas.height = pixelHeight
	return { canvas, context: canvas.getContext('2d')! }
}

export function painted(width: number, height: number, paint: (context: TCanvasContext) => void): TSurface['canvas'] {
	const surface = createSurface(width, height)
	paint(surface.context)
	return surface.canvas
}

export function shaded(width: number, height: number, shade: (horizontal: number, vertical: number) => readonly [number, number, number, number]): TSurface['canvas'] {
	return painted(width, height, (context) => {
		const image = context.createImageData(width, height)
		for (let row = 0; row < height; row++) {
			for (let column = 0; column < width; column++) image.data.set(shade(column / width, row / height), (row * width + column) * 4)
		}
		context.putImageData(image, 0, 0)
	})
}

export type TLook<Palettes extends Readonly<Record<TSceneMode, unknown>>> = {
	readonly mode: TSceneMode
	readonly palette: Palettes[TSceneMode]
	readonly recolor: <Value>(value: Value) => Value
}

const keepColors = <Value>(value: Value): Value => value

export function byLook<const Palettes extends Readonly<Record<TSceneMode, unknown>>, Scene>(palettes: Palettes, anchors: Readonly<Record<TSceneMode, string>>, build: (look: TLook<Palettes>) => Scene): (settings: TCanvasSettings) => Scene {
	let current: { readonly key: string; readonly scene: Scene } | undefined
	return (settings) => {
		const mode: TSceneMode = isLightMode(settings) ? 'light' : 'dark'
		const { accentHue, accentStrength } = settings
		const key = `${mode}:${accentHue}:${accentStrength}`
		if (current?.key !== key) {
			const shift = typeof accentHue === 'number' && typeof accentStrength === 'number' ? { turn: accentHue - describeHex(anchors[mode]).hue, strength: accentStrength } : undefined
			const recolor = shift === undefined ? keepColors : <Value>(value: Value): Value => shiftColors(value, shift)
			current = { key, scene: build({ mode, palette: recolor<Palettes[TSceneMode]>(palettes[mode]), recolor }) }
		}
		return current.scene
	}
}

export function withAlpha(color: string, alpha: number): string {
	return color.replace(/[\d.]+\)$/, `${alpha.toFixed(3)})`)
}

export function glowSprite(size: number, color: string, core: string, coreRatio = 0.14): TSurface['canvas'] {
	return painted(size, size, (context) => {
		const middle = size / 2
		const gradient = context.createRadialGradient(middle, middle, 0, middle, middle, middle)
		gradient.addColorStop(0, core)
		for (let step = 0; step <= GLOW_STEPS; step++) {
			const progress = step / GLOW_STEPS
			gradient.addColorStop(mix(coreRatio, 1, progress), withAlpha(color, 0.75 * (1 - progress) * Math.exp(-progress * 4.5)))
		}
		context.fillStyle = gradient
		context.fillRect(0, 0, size, size)
	})
}

export function clamp(value: number, minimum = 0, maximum = 1): number {
	return Math.min(maximum, Math.max(minimum, value))
}

export const panAt = (x: number, width: number): number => clamp((x / width) * 2 - 1, -1)

export function smoothstep(start: number, end: number, value: number): number {
	const progress = clamp((value - start) / (end - start))
	return progress * progress * (3 - 2 * progress)
}

export function mix(start: number, end: number, progress: number): number {
	return start + (end - start) * progress
}

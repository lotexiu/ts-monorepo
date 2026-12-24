import { computed } from '@lotexiu/typescript'
import { isBetween, isBoolean, persistedSignal } from '../core/persisted'

export const SCREEN_LIMITS = { BRIGHTNESS: 0.35, WARMTH: 0.1 } as const

const FULL = 255
const GREEN_LOSS = 92
const BLUE_LOSS = 176

export const nightLight = persistedSignal('atlas.screen.night', false, isBoolean)
export const nightWarmth = persistedSignal<number>('atlas.screen.warmth', 0.5, isBetween(SCREEN_LIMITS.WARMTH, 1))
export const screenBrightness = persistedSignal<number>('atlas.screen.brightness', 1, isBetween(SCREEN_LIMITS.BRIGHTNESS, 1))

export function tintOf(warmth: number, brightness: number): string | undefined {
	if (warmth === 0 && brightness === 1) return undefined
	const channel = (loss: number) => Math.round((FULL - loss * warmth) * brightness)
	return `rgb(${channel(0)} ${channel(GREEN_LOSS)} ${channel(BLUE_LOSS)})`
}

export const screenTint = computed(() => tintOf(nightLight() ? nightWarmth() : 0, screenBrightness()))

export function tintScreen(): () => void {
	let layer: HTMLElement | undefined
	const apply = () => {
		const tint = screenTint()
		if (tint === undefined) {
			layer?.remove()
			layer = undefined
			return
		}
		if (layer === undefined) {
			layer = document.createElement('div')
			layer.className = 'screen-tint'
			document.body.append(layer)
		}
		layer.style.backgroundColor = tint
	}
	apply()
	return screenTint.subscribe(apply)
}

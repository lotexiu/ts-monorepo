import { activeBands, responseOf } from './filters'
import type { TBand } from './types'

const LIGHTNESS = 0.74
const CHROMA = 0.17
const NEUTRAL_CHROMA = 0.02
const FIRST_HUE = 25
const HUE_SPAN = 290
const FULL_IMPACT_DECIBELS = 3
const SILENT_DECIBELS = 0.05
const FULL_CIRCLE_DEGREES = 360

const toRadians = (degrees: number) => (degrees * Math.PI) / 180

const colorOf = (hue: number, chroma: number) => `oklch(${LIGHTNESS} ${chroma.toFixed(3)} ${hue.toFixed(1)})`

export function bandHue(bands: readonly TBand[], band: TBand): number {
	const rank = bands.filter((other) => other.frequency < band.frequency).length
	return FIRST_HUE + (bands.length <= 1 ? 0 : (HUE_SPAN * rank) / (bands.length - 1))
}

export const bandColor = (bands: readonly TBand[], band: TBand) => colorOf(bandHue(bands, band), CHROMA)

export function heatColors(bands: readonly TBand[], frequencies: readonly number[]): string[] {
	const active = activeBands(bands)
	const contributions = active.map((band) => ({ hue: toRadians(bandHue(bands, band)), levels: responseOf([band], frequencies) }))
	return frequencies.map((_frequency, index) => {
		let total = 0
		let horizontal = 0
		let vertical = 0
		for (const { hue, levels } of contributions) {
			const weight = Math.abs(levels[index]) ** 2
			total += Math.abs(levels[index])
			horizontal += weight * Math.cos(hue)
			vertical += weight * Math.sin(hue)
		}
		if (total < SILENT_DECIBELS) return colorOf(0, NEUTRAL_CHROMA)
		const hue = (Math.atan2(vertical, horizontal) * 180) / Math.PI
		const chroma = NEUTRAL_CHROMA + (CHROMA - NEUTRAL_CHROMA) * Math.min(1, total / FULL_IMPACT_DECIBELS)
		return colorOf((hue + FULL_CIRCLE_DEGREES) % FULL_CIRCLE_DEGREES, chroma)
	})
}

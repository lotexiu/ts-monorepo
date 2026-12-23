import { AnalogBandUtils } from '@lotexiu/typescript'
import { LIMITS, clamp } from './limits'
import type { TBand } from './types'

export const frequencyRange = (count: number) => Array.from({ length: count }, (_unused, index) => LIMITS.frequency.minimum * (LIMITS.frequency.maximum / LIMITS.frequency.minimum) ** (index / (count - 1)))

const PEAK_FREQUENCIES = frequencyRange(300)

export function activeBands(bands: readonly TBand[]): readonly TBand[] {
	const soloed = bands.some((band) => band.solo)
	return bands.filter((band) => band.type !== 'off' && !band.mute && (!soloed || band.solo))
}

export function responseOf(bands: readonly TBand[], frequencies: readonly number[]): number[] {
	return AnalogBandUtils.response(bands, frequencies)
}

export const peakOf = (bands: readonly TBand[], preamp: number) => preamp + Math.max(...responseOf(bands, PEAK_FREQUENCIES))

export const headroomFor = (bands: readonly TBand[]) => clamp(-Math.ceil(Math.max(0, peakOf(bands, 0)) * 2) / 2, LIMITS.preamp) || 0

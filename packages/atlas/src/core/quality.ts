import { computed, signal } from '@lotexiu/typescript'
import { deskTheme } from '../themes/engine'
import { LIVE_BLUR_WINDOWS } from './declarations'

const RECENT_RATES_KEPT = 20
const DROP_RATIO = 0.7
const RECOVER_RATIO = 0.92
const DROPS_BEFORE_REDUCING = 2
const FIRST_STEADY_BEFORE_RAISING = 8
const MAXIMUM_STEADY_BEFORE_RAISING = 240
const SAMPLES_AFTER_RAISE_THAT_COUNT_AS_FAILED = 10
const MINIMUM_PEAK = 30

const frontBlurLimit = signal(LIVE_BLUR_WINDOWS)
const frontBlurOnly = computed(() => (deskTheme.activeAdjustments() as { frontBlurOnly?: boolean }).frontBlurOnly)

export const liveBlurLimit = computed(() => (frontBlurOnly() === true ? frontBlurLimit() : Infinity))

export const liveBlurSummary = computed(() => {
	if (frontBlurOnly() === undefined) return 'este estilo não usa desfoque'
	return frontBlurOnly() ? `janelas com desfoque: ${frontBlurLimit()} (ajusta sozinho conforme o fps)` : 'desfoque em todas as janelas'
})

const recentRates: number[] = []
let drops = 0
let steady = 0
let requiredSteady = FIRST_STEADY_BEFORE_RAISING
let samplesSinceRaise = Infinity

export function adaptQuality(framesPerSecond: number): void {
	if (frontBlurOnly() !== true) return
	samplesSinceRaise += 1
	recentRates.push(framesPerSecond)
	if (recentRates.length > RECENT_RATES_KEPT) recentRates.shift()
	const peak = Math.max(...recentRates)
	if (peak < MINIMUM_PEAK || recentRates.length < RECENT_RATES_KEPT / 2) return
	if (framesPerSecond < peak * DROP_RATIO) {
		steady = 0
		drops += 1
		if (drops >= DROPS_BEFORE_REDUCING && frontBlurLimit() > 0) {
			if (samplesSinceRaise <= SAMPLES_AFTER_RAISE_THAT_COUNT_AS_FAILED) requiredSteady = Math.min(requiredSteady * 2, MAXIMUM_STEADY_BEFORE_RAISING)
			frontBlurLimit.set(frontBlurLimit() - 1)
			drops = 0
			recentRates.length = 0
		}
		return
	}
	drops = 0
	if (framesPerSecond >= peak * RECOVER_RATIO && frontBlurLimit() < LIVE_BLUR_WINDOWS) {
		steady += 1
		if (steady >= requiredSteady) {
			frontBlurLimit.set(frontBlurLimit() + 1)
			steady = 0
			samplesSinceRaise = 0
		}
	} else steady = 0
}

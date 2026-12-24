import { computed } from '@lotexiu/typescript'
import { deskTheme } from '../themes/engine'
import { LIVE_BLUR_WINDOWS } from './declarations'
import { LoadGovernor } from './load-governor'

const blurGovernor = new LoadGovernor(LIVE_BLUR_WINDOWS)
const frontBlurOnly = computed(() => (deskTheme.activeAdjustments() as { frontBlurOnly?: boolean }).frontBlurOnly)

export const liveBlurLimit = computed(() => (frontBlurOnly() === true ? blurGovernor.level() : Infinity))

export const liveBlurSummary = computed(() => {
	if (frontBlurOnly() === undefined) return 'este estilo não usa desfoque'
	return frontBlurOnly() ? `janelas com desfoque: ${blurGovernor.level()} (ajusta sozinho conforme o fps)` : 'desfoque em todas as janelas'
})

export function adaptQuality(framesPerSecond: number): void {
	if (frontBlurOnly() === true) blurGovernor.sample(framesPerSecond)
}

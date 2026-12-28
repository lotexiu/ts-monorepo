import { notificationShown } from '../core/notifications'
import { createOverlay } from './overlay'
import { flashOnNotice } from './preferences'

const FLASH_MILLISECONDS = 900
const RESTING_MILLISECONDS = 1500

let lastFlash = Number.NEGATIVE_INFINITY

export function flashScreen(): void {
	const now = performance.now()
	if (now - lastFlash < RESTING_MILLISECONDS) return
	lastFlash = now
	const layer = createOverlay('notice-flash')
	const animation = layer.animate({ opacity: [0, 1, 0] }, { duration: FLASH_MILLISECONDS, easing: 'ease-in-out' })
	animation.onfinish = () => layer.remove()
}

export const installFlash = (): (() => void) =>
	notificationShown.subscribe(() => {
		if (flashOnNotice()) flashScreen()
	})
